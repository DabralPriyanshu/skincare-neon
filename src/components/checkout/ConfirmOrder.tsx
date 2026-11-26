"use client";

import { useCart, usePayments } from "@payloadcms/plugin-ecommerce/client/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/i18n/client";

import { orderUrl } from "./PaymentForm";

const GIVE_UP_MS = 20_000;

/** Landing page after a redirect payment (TWINT, some wallets): turns the paid intent into an order. */
export function ConfirmOrder() {
  const { t } = useI18n();
  const c = t.checkout;
  const { confirmOrder } = usePayments();
  const { cart, clearCart } = useCart();
  const params = useSearchParams();
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const paymentIntentID = params.get("payment_intent");
  const failed = params.get("redirect_status") === "failed";
  const email = params.get("email") ?? undefined;

  useEffect(() => {
    if (started.current || !paymentIntentID || failed || !cart?.items?.length) return;
    started.current = true;
    confirmOrder("stripe", { additionalData: { paymentIntentID, ...(email ? { customerEmail: email } : {}) } })
      .then(async (result) => {
        router.replace(orderUrl(result, email) ?? "/orders");
        await clearCart();
      })
      .catch(() => setError(c.autoConfirmFailed));
  }, [c.autoConfirmFailed, cart, clearCart, confirmOrder, email, failed, paymentIntentID, router]);

  // The bag may be gone (page reloaded, another browser): don't spin forever.
  useEffect(() => {
    if (!paymentIntentID || failed) return;
    const timer = setTimeout(() => {
      if (!started.current) setError(c.autoConfirmFailed);
    }, GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [c.autoConfirmFailed, failed, paymentIntentID]);

  if (!paymentIntentID || failed || error) {
    return (
      <div className="notice">
        <h1 className="page__title">{c.notCompleted}</h1>
        <p>{error ?? c.cancelled}</p>
        <Link className="btn btn--primary" href="/checkout">
          {c.backToCheckout}
        </Link>
      </div>
    );
  }

  return (
    <div className="notice" role="status">
      <span className="spinner" aria-hidden="true" />
      <h1 className="page__title">{c.confirming}</h1>
      <p>{c.confirmingNote}</p>
    </div>
  );
}
