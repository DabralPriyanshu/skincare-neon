import { stripeAdapter } from "@payloadcms/plugin-ecommerce/payments/stripe";
import type { PaymentAdapter } from "@payloadcms/plugin-ecommerce/types";
import type { Payload } from "payload";
import Stripe from "stripe";

import type { Transaction } from "@/payload-types";

import { shippingFor } from "./shipping";
import { stripeWebhooks } from "./stripeWebhooks";

type Options = { secretKey: string; publishableKey: string; webhookSecret: string };
type Rel = number | { id: number } | null | undefined;
type CartItem = { product?: Rel; variant?: Rel; quantity?: number | null };
/** Reported to the shopper as "sold out"; other errors stay generic. */
class StockError extends Error {}
type Line = { product: number; variant?: number; quantity: number };

const idOf = (value: Rel) => (value && typeof value === "object" ? value.id : value);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Prices and stock straight from the database, so the charge never depends on what the browser sent. */
async function priceLines(payload: Payload, items: CartItem[]) {
  const lines: Line[] = [];
  let amount = 0;
  for (const item of items) {
    const product = idOf(item.product);
    const variant = idOf(item.variant);
    const quantity = item.quantity ?? 1;
    if (!product) throw new StockError("A product in the bag is out of stock.");
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Invalid quantity in the bag.");

    const productDoc = await payload.findByID({ collection: "products", id: product, depth: 0 });
    const variantDoc = variant ? await payload.findByID({ collection: "variants", id: variant, depth: 0 }) : null;
    if (variantDoc && idOf(variantDoc.product as Rel) !== product) throw new Error("This option does not belong to the product.");
    if (productDoc.enableVariants && !variantDoc) throw new Error("Choose an option for the product.");

    const source = variantDoc ?? productDoc;
    if (productDoc._status !== "published" || (source.inventory ?? 0) < quantity) {
      throw new StockError(`${productDoc.title} is out of stock.`);
    }
    if (typeof source.priceInCHF !== "number" || source.priceInCHF <= 0) throw new Error(`${productDoc.title} has no price.`);

    amount += source.priceInCHF * quantity;
    lines.push({ product, ...(variant ? { variant } : {}), quantity });
  }
  return { lines, amount };
}

/**
 * The plugin's Stripe adapter with its own payment steps. The plugin's versions keep the whole bag in Stripe
 * metadata (limited to 500 characters, so bigger bags fail) and charge a stored subtotal that can be out of date.
 * Here the bag and address live in our transaction record and the total is calculated from current prices.
 */
export function shopStripe({ secretKey, publishableKey, webhookSecret }: Options): PaymentAdapter {
  const base = stripeAdapter({ secretKey, publishableKey, webhookSecret, webhooks: stripeWebhooks as never });
  const client = () => {
    if (!secretKey || secretKey === "sk_test_") throw new Error("STRIPE_SECRET_KEY is missing.");
    return new Stripe(secretKey);
  };

  /** TWINT + cards. Apple Pay and Google Pay are part of "card" and appear on devices that support them. */
  async function createIntent(stripe: Stripe, params: Stripe.PaymentIntentCreateParams, payload: Payload) {
    try {
      return await stripe.paymentIntents.create({ ...params, payment_method_types: ["card", "twint"] });
    } catch (err) {
      const twintOff =
        err instanceof Stripe.errors.StripeInvalidRequestError && /twint|payment.method.type/i.test(err.message);
      if (!twintOff) throw err;
      payload.logger.warn("TWINT is not enabled in the Stripe dashboard (Settings → Payment methods); offering cards and wallets only.");
      return stripe.paymentIntents.create({ ...params, payment_method_types: ["card"] });
    }
  }

  return {
    ...base,

    initiatePayment: async ({ data, req, transactionsSlug }) => {
      const { payload, user } = req;
      const email = data.customerEmail?.trim();
      const shipping = data.shippingAddress;
      if (!email) throw new Error("A valid email is required.");
      if (!shipping) throw new Error("A shipping address is required.");

      const stripe = client();
      let priced;
      try {
        priced = await priceLines(payload, (data.cart.items ?? []) as CartItem[]);
      } catch (err) {
        // The checkout page turns an "error" in the reply into the sold-out message.
        if (err instanceof StockError) return { message: err.message, error: err.message };
        throw err;
      }
      const { lines } = priced;
      // Products plus Swiss Post shipping (free from CHF 80).
      const amount = priced.amount + shippingFor(priced.amount);
      const customer = (await stripe.customers.list({ email, limit: 1 })).data[0] ?? (await stripe.customers.create({ email }));
      const intent = await createIntent(
        stripe,
        { amount, currency: "chf", customer: customer.id, metadata: { cartID: String(data.cart.id) } },
        payload,
      );

      await payload.create({
        collection: transactionsSlug as "transactions",
        data: {
          ...(user ? { customer: user.id as number } : { customerEmail: email }),
          amount,
          currency: "CHF",
          cart: data.cart.id as number,
          items: lines,
          billingAddress: shipping as Transaction["billingAddress"],
          paymentMethod: "stripe",
          status: "pending",
          stripe: { customerID: customer.id, paymentIntentID: intent.id },
        },
        req,
      });

      return { message: "Payment initiated", clientSecret: intent.client_secret ?? "", paymentIntentID: intent.id, amount };
    },

    confirmOrder: async ({ data, finalizeOrder, req }) => {
      const paymentIntentID = data.paymentIntentID;
      if (typeof paymentIntentID !== "string" || !paymentIntentID) throw new Error("PaymentIntent ID is required.");

      const { docs } = await req.payload.find({
        collection: "transactions",
        where: { "stripe.paymentIntentID": { equals: paymentIntentID } },
        depth: 0,
        limit: 2,
        pagination: false,
        req,
      });
      const transaction = docs[0];
      if (docs.length !== 1) throw new Error("No matching transaction for this payment.");

      // The payment must belong to this shopper and this bag.
      if (String(idOf(transaction.cart as Rel)) !== String(data.cartID)) throw new Error("Bag does not match the payment.");
      const owner = idOf(transaction.customer as Rel);
      if (req.user ? owner !== req.user.id : owner || !same(transaction.customerEmail ?? "", String(data.customerEmail ?? ""))) {
        throw new Error("Customer does not match the payment.");
      }

      const intent = await client().paymentIntents.retrieve(paymentIntentID);
      if (intent.status !== "succeeded") throw new Error("Payment not completed.");
      if (intent.amount !== transaction.amount || intent.currency.toUpperCase() !== transaction.currency) {
        throw new Error("Paid amount does not match the order.");
      }

      const order = await finalizeOrder({
        orderData: {
          amount: transaction.amount,
          currency: transaction.currency,
          ...(owner ? { customer: owner } : { customerEmail: transaction.customerEmail }),
          items: (transaction.items ?? []).map((i) => ({
            product: idOf(i.product as Rel),
            ...(i.variant ? { variant: idOf(i.variant as Rel) } : {}),
            quantity: i.quantity,
          })),
          shippingAddress: transaction.billingAddress,
          status: "processing",
        } as never,
        transactionID: transaction.id,
      });
      const accessToken = (order as { accessToken?: string | null }).accessToken;
      return {
        message: "Order confirmed",
        orderID: order.id as number,
        transactionID: transaction.id,
        ...(accessToken ? { accessToken } : {}),
      };
    },
  };
}
