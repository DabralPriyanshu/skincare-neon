import { commitTransaction, initTransaction, killTransaction, type Payload, type PayloadRequest } from "payload";
import type Stripe from "stripe";

import type { Order, Transaction } from "@/payload-types";

import { BRAND } from "./brand";
import { formatCHF } from "./currency";

/**
 * Stripe → shop events ("batman task"). Stripe signs every event; the plugin's endpoint
 * (/api/payments/stripe/webhooks) checks the signature before any of these run. A handler that throws makes
 * the endpoint answer 500, and Stripe retries the event later.
 */

type Handler = (args: { event: Stripe.Event; req: PayloadRequest; stripe: Stripe }) => Promise<void>;
type Rel = number | { id: number } | null | undefined;
const idOf = (value: Rel) => (value && typeof value === "object" ? value.id : value);

async function transactionFor(payload: Payload, paymentIntentID: string, req: PayloadRequest) {
  const { docs } = await payload.find({
    collection: "transactions",
    where: { "stripe.paymentIntentID": { equals: paymentIntentID } },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req,
  });
  return docs[0] as Transaction | undefined;
}

async function orderForTransaction(payload: Payload, transaction: Transaction, req: PayloadRequest) {
  const orderID = idOf(transaction.order as Rel);
  if (!orderID) return undefined;
  return (await payload.findByID({ collection: "orders", id: orderID, depth: 0, overrideAccess: true, req })) as Order;
}

/**
 * Payment went through. Normally the shopper's browser has already turned it into an order; if it hasn't
 * (tab closed, connection lost, never came back from the TWINT app), create the order here. The transaction is
 * claimed atomically (pending → processing), exactly as the browser's confirmation does, so only one of the two
 * ever creates the order.
 */
const paymentSucceeded: Handler = async ({ event, req }) => {
  const { payload } = req;
  const intent = event.data.object as Stripe.PaymentIntent;
  const transaction = await transactionFor(payload, intent.id, req);
  if (!transaction) {
    payload.logger.info(`Stripe webhook: no shop transaction for ${intent.id}; ignored.`);
    return;
  }
  if (transaction.order || transaction.status !== "pending") return; // already settled by the browser
  if (intent.amount !== transaction.amount || intent.currency.toUpperCase() !== transaction.currency) {
    payload.logger.error(`Stripe webhook: amount/currency of ${intent.id} doesn't match transaction ${transaction.id}; no order created.`);
    return;
  }

  const shouldCommit = await initTransaction(req);
  try {
    const claimed = await payload.db.updateOne({
      collection: "transactions",
      data: { status: "processing" },
      options: { atomic: true },
      req,
      where: { and: [{ id: { equals: transaction.id } }, { status: { equals: "pending" } }, { order: { exists: false } }] },
    });
    if (!claimed) {
      if (shouldCommit) await commitTransaction(req);
      return; // the browser got there first
    }

    const owner = idOf(transaction.customer as Rel);
    const items = (transaction.items ?? []).map((i) => ({
      product: idOf(i.product as Rel),
      ...(i.variant ? { variant: idOf(i.variant as Rel) } : {}),
      quantity: i.quantity,
    }));
    const order = (await payload.create({
      collection: "orders",
      data: {
        amount: transaction.amount,
        currency: transaction.currency,
        ...(owner ? { customer: owner } : { customerEmail: transaction.customerEmail }),
        items,
        shippingAddress: transaction.billingAddress,
        status: "processing",
        transactions: [transaction.id],
      } as never,
      overrideAccess: true,
      req,
    })) as Order;

    const cartID = idOf(transaction.cart as Rel);
    if (cartID) {
      await payload.update({ collection: "carts", id: cartID, data: { purchasedAt: new Date().toISOString() } as never, overrideAccess: true, req });
    }
    for (const item of items) {
      const collection = item.variant ? "variants" : "products";
      const id = item.variant ?? item.product;
      if (!id) continue;
      await payload.db.updateOne({ collection, id, data: { inventory: { $inc: -item.quantity } } as never, req });
    }
    await payload.update({ collection: "transactions", id: transaction.id, data: { order: order.id, status: "succeeded" }, overrideAccess: true, req });

    if (shouldCommit) await commitTransaction(req);
    payload.logger.info(`Stripe webhook: created order #${order.id} for ${intent.id} (the browser didn't).`);
  } catch (err) {
    if (shouldCommit) await killTransaction(req);
    throw err; // Stripe will retry
  }
};

/** Card declined, TWINT refused, … : mark the waiting transaction as failed so the admin sees it. */
const paymentFailed: Handler = async ({ event, req }) => {
  const { payload } = req;
  const intent = event.data.object as Stripe.PaymentIntent;
  const transaction = await transactionFor(payload, intent.id, req);
  if (!transaction || transaction.status !== "pending") return;
  await payload.update({ collection: "transactions", id: transaction.id, data: { status: "failed" }, overrideAccess: true, req });
};

/**
 * Refunded in the Stripe dashboard: a full refund sets the order to Refunded, which emails the customer.
 * Partial refunds leave the order as it is (logged), since part of it was kept.
 */
const chargeRefunded: Handler = async ({ event, req }) => {
  const { payload } = req;
  const charge = event.data.object as Stripe.Charge;
  const intentID = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!intentID) return;
  const transaction = await transactionFor(payload, intentID, req);
  if (!transaction) return;
  if (charge.amount_refunded < charge.amount) {
    payload.logger.info(`Stripe webhook: partial refund (${formatCHF(charge.amount_refunded)}) on transaction ${transaction.id}; order status unchanged.`);
    return;
  }
  if (transaction.status !== "refunded") {
    await payload.update({ collection: "transactions", id: transaction.id, data: { status: "refunded" }, overrideAccess: true, req });
  }
  const order = await orderForTransaction(payload, transaction, req);
  if (order && order.status !== "refunded") {
    // The orders afterChange hook sends the customer the refund email.
    await payload.update({ collection: "orders", id: order.id, data: { status: "refunded" }, overrideAccess: true, req });
  }
};

/** A customer disputed the payment with their bank: alert the shop, who must answer in Stripe before the deadline. */
const disputeCreated: Handler = async ({ event, req }) => {
  const { payload } = req;
  const dispute = event.data.object as Stripe.Dispute;
  const to = process.env.STORE_NOTIFICATION_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!to) return;
  const intentID = typeof dispute.payment_intent === "string" ? dispute.payment_intent : dispute.payment_intent?.id;
  const transaction = intentID ? await transactionFor(payload, intentID, req) : undefined;
  const orderID = transaction ? idOf(transaction.order as Rel) : undefined;
  const due = dispute.evidence_details?.due_by ? new Date(dispute.evidence_details.due_by * 1000).toLocaleDateString("de-CH") : "see Stripe";
  await payload.sendEmail({
    to,
    subject: `${BRAND}: payment disputed${orderID ? ` (order #${orderID})` : ""}`,
    html: `<p>A customer disputed a payment of <strong>${formatCHF(dispute.amount)}</strong> with their bank.</p>
<p>Reason: ${dispute.reason}${orderID ? `<br>Order: #${orderID}` : ""}<br>Respond in the Stripe dashboard by: <strong>${due}</strong></p>
<p>Stripe → Payments → Disputes. Without a response the money goes back to the customer.</p>`,
  });
};

export const stripeWebhooks: Record<string, Handler> = {
  "payment_intent.succeeded": paymentSucceeded,
  "payment_intent.payment_failed": paymentFailed,
  "charge.refunded": chargeRefunded,
  "charge.dispute.created": disputeCreated,
};
