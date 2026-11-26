"use client";

import { useAddresses, useCart, usePayments } from "@payloadcms/plugin-ecommerce/client/react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { BagLines } from "@/components/BagLines";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { bagLines, bagSignature, bagTotal } from "@/lib/cart";
import { formatCHF } from "@/lib/currency";
import { shippingFor } from "@/lib/shipping";
import { productImages } from "@/lib/product";
import { useAuth } from "@/providers/Auth";

import { AddressFields, AddressText, readAddress, type AddressInput } from "./AddressFields";
import { PayBadges } from "./PayBadges";
import { PaymentForm } from "./PaymentForm";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
const stripePromise = publishableKey.startsWith("pk_") && publishableKey.length > 10 ? loadStripe(publishableKey) : null;

const NEW = "new";

/** Only the address itself, without the ids and dates a saved address carries. */
const plainAddress = (a: AddressInput): AddressInput => ({
  firstName: a.firstName,
  lastName: a.lastName,
  company: a.company,
  addressLine1: a.addressLine1,
  addressLine2: a.addressLine2,
  postalCode: a.postalCode,
  city: a.city,
  country: a.country,
  phone: a.phone,
});

type Payment = { clientSecret: string; amount: number; signature: string; address: AddressInput; email: string };

export function CheckoutPage() {
  const { locale, t } = useI18n();
  const c = t.checkout;
  const { user } = useAuth();
  const { cart, isLoading } = useCart();
  const { addresses, createAddress } = useAddresses();
  const { initiatePayment } = usePayments();

  const [email, setEmail] = useState("");
  const [choice, setChoice] = useState<string>("");
  const [address, setAddress] = useState<AddressInput | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waited, setWaited] = useState(false);

  // The bag is fetched after the page loads; don't call it empty before it had time to arrive.
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  const lines = bagLines(cart);
  const total = bagTotal(lines);
  const signature = bagSignature(lines);
  const hasProblem = lines.some((l) => l.problem);
  const saved = addresses ?? [];
  const selected = choice || (saved[0] ? String(saved[0].id) : NEW);

  // The bag was changed (e.g. in the drawer) after the payment was prepared: the amount no longer fits.
  if (payment && !placing && payment.signature !== signature) {
    setPayment(null);
    setError(c.bagChanged);
  }

  if (placing) {
    return (
      <div className="notice" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>{c.confirming}</p>
      </div>
    );
  }

  if (!lines.length) {
    return waited || cart ? (
      <div className="empty">
        <p>{c.empty}</p>
        <Link className="btn btn--primary" href="/shop">
          {c.continueShopping}
        </Link>
      </div>
    ) : (
      <div className="notice" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>{c.loading}</p>
      </div>
    );
  }

  const toPayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setError(null);
    if (hasProblem) return setError(c.fixBag);
    setBusy(true);
    try {
      let shipping: AddressInput;
      if (user && selected !== NEW) {
        const found = saved.find((a) => String(a.id) === selected);
        if (!found) return setError(c.chooseAddress);
        shipping = plainAddress(found);
      } else {
        shipping = readAddress(form);
        if (user && new FormData(form).get("saveAddress")) {
          const ok = await createAddress(shipping).then(
            () => true,
            () => false,
          );
          // Select the address just saved (newest first) if the shopper comes back to this step.
          if (ok) setChoice("");
        }
      }
      setAddress(shipping);

      const result = (await initiatePayment("stripe", {
        additionalData: {
          ...(user ? {} : { customerEmail: email.trim() }),
          billingAddress: shipping,
          shippingAddress: shipping,
        },
      })) as unknown as { clientSecret?: string; amount?: number } | undefined;

      if (!result?.clientSecret) throw new Error();
      setPayment({
        clientSecret: result.clientSecret,
        amount: result.amount ?? total + shippingFor(total),
        signature,
        address: shipping,
        email: user?.email ?? email.trim(),
      });
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      setError(/stock|inventory/i.test(raw) ? c.soldOut : c.startFailed);
    } finally {
      setBusy(false);
    }
  };

  // What the shopper pays: the server's amount once payment has started, otherwise products + shipping.
  const due = payment?.amount ?? total + shippingFor(total);

  return (
    <div className="checkout">
      <div className="checkout__main">
        {!payment ? (
          <form className="checkout__form" onSubmit={toPayment}>
            <section className="panel" aria-labelledby="products-title">
              <h2 id="products-title" className="panel__title">
                <span className="panel__n">1</span> {c.products}
              </h2>
              <BagLines lines={lines} />
            </section>

            <section className="panel" aria-labelledby="contact-title">
              <h2 id="contact-title" className="panel__title">
                <span className="panel__n">2</span> {c.contact}
              </h2>
              {user ? (
                <p>
                  {fmt(c.signedInAs, { email: user.email })}{" "}
                  <Link href="/logout" className="text-link">
                    {c.notYou}
                  </Link>
                </p>
              ) : (
                <>
                  <div className="field field--wide">
                    <label htmlFor="email">{c.email}</label>
                    <input className="field__input" id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <p className="muted">
                    {c.haveAccount}{" "}
                    <Link className="text-link" href="/login?redirect=/checkout">
                      {c.login}
                    </Link>{" "}
                    {c.haveAccountAfter}
                  </p>
                </>
              )}
            </section>

            <section className="panel" aria-labelledby="ship-title">
              <h2 id="ship-title" className="panel__title">
                <span className="panel__n">3</span> {c.shipping}
              </h2>
              {user && saved.length > 0 && (
                <fieldset className="choices">
                  <legend className="sr-only">{c.chooseSaved}</legend>
                  {saved.map((a) => (
                    <label key={a.id} className="choice">
                      <input type="radio" name="addressChoice" value={a.id} checked={selected === String(a.id)} onChange={() => setChoice(String(a.id))} />
                      <AddressText address={a} />
                    </label>
                  ))}
                  <label className="choice">
                    <input type="radio" name="addressChoice" value={NEW} checked={selected === NEW} onChange={() => setChoice(NEW)} />
                    {c.newAddress}
                  </label>
                </fieldset>
              )}
              {(!user || selected === NEW) && (
                <>
                  <AddressFields initial={user ? undefined : (address ?? undefined)} />
                  {user && (
                    <label className="check">
                      <input type="checkbox" name="saveAddress" defaultChecked /> {c.saveAddress}
                    </label>
                  )}
                </>
              )}
            </section>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {stripePromise ? (
              <button className="btn btn--primary btn--lg" type="submit" disabled={busy || isLoading || hasProblem}>
                {busy ? c.preparing : c.continue}
              </button>
            ) : (
              <div className="panel" role="status">
                <h2 className="panel__title">
                  <span className="panel__n">4</span> {c.notConnectedTitle}
                </h2>
                <p>{fmt(c.notConnectedText, { public: "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", secret: "STRIPE_SECRET_KEY" })}</p>
              </div>
            )}
          </form>
        ) : (
          <section className="panel" aria-labelledby="pay-title">
            <h2 id="pay-title" className="panel__title">
              <span className="panel__n">4</span> {c.payment}
            </h2>
            <div className="panel__summary">
              <span className="muted">{c.shippingTo}</span>
              <AddressText address={payment.address} />
            </div>
            <Elements
              key={payment.clientSecret}
              stripe={stripePromise}
              options={{
                clientSecret: payment.clientSecret,
                locale,
                // The card form lives in Stripe's frame, so it loads the shop's font itself.
                fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@400;500;600&display=swap" }],
                appearance: {
                  theme: "stripe",
                  variables: {
                    colorPrimary: "#8a6244",
                    colorText: "#1c1c1c",
                    colorDanger: "#b32e5c",
                    borderRadius: "12px",
                    fontFamily: "'Red Hat Display', system-ui, sans-serif",
                    spacingUnit: "4px",
                  },
                },
              }}
            >
              <PaymentForm
                customerEmail={payment.email}
                address={payment.address}
                amount={payment.amount}
                onCancel={() => setPayment(null)}
                onPlaced={() => setPlacing(true)}
              />
            </Elements>
          </section>
        )}
      </div>

      <aside className="summary" aria-labelledby="summary-title">
        <h2 id="summary-title" className="panel__title">
          {c.summary}
        </h2>
        <ul className="summary__list" role="list">
          {lines.map(({ key, product, variant, quantity, total: lineTotal }) => {
            if (!product) return null;
            const img = productImages(product)[0];
            return (
              <li key={key} className="summary__item">
                <span className="summary__img">
                  {img && <Image src={img.url} alt="" fill sizes="64px" />}
                  <span className="summary__qty" aria-label={fmt(c.quantity, { n: quantity })}>
                    {quantity}
                  </span>
                </span>
                <span className="summary__name">
                  {product.title}
                  {variant && <span className="muted"> · {variant.title}</span>}
                </span>
                <span className="price">{formatCHF(lineTotal)}</span>
              </li>
            );
          })}
        </ul>
        <dl className="summary__totals">
          <div>
            <dt>{c.subtotal}</dt>
            <dd className="price">{formatCHF(total)}</dd>
          </div>
          <div>
            <dt>{c.shippingCost}</dt>
            <dd className={shippingFor(total) ? "price" : undefined}>{shippingFor(total) ? formatCHF(shippingFor(total)) : c.free}</dd>
          </div>
          <div className="summary__grand">
            <dt>{c.total}</dt>
            <dd className="price">{formatCHF(due)}</dd>
          </div>
        </dl>
        <p className="muted">{c.payNote}</p>
        <PayBadges label={c.accepted} />
      </aside>
    </div>
  );
}
