"use client";

import { useActionState, useState } from "react";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";

import { requestReturn, type ReturnFormState } from "./actions";

const initial: ReturnFormState = { status: "idle" };

type Props = { orderId: number; email: string; accessToken: string; deadline: string };

/** "Request a return" on a shipped order: a button that opens a short form with the reason. */
export function ReturnRequest({ orderId, email, accessToken, deadline }: Props) {
  const { t } = useI18n();
  const r = t.orders.returns;
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(requestReturn, initial);

  if (state.status === "sent") {
    return (
      <p className="return-done" role="status">
        {r.sent}
      </p>
    );
  }
  if (state.status === "closed") {
    return <p className="muted">{r.closed}</p>;
  }

  if (!open) {
    return (
      <div className="return-cta">
        <p className="muted">{fmt(r.until, { date: deadline })}</p>
        <button className="btn btn--ghost" type="button" onClick={() => setOpen(true)}>
          {r.button}
        </button>
      </div>
    );
  }

  return (
    <form className="auth-form" action={action} noValidate>
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="accessToken" value={accessToken} />
      {state.status === "failed" && (
        <p className="form-error" role="alert">
          {r.failed}
        </p>
      )}
      <div className="field">
        <label htmlFor="return-reason">{r.reasonLabel}</label>
        <textarea
          className="field__input field__textarea"
          id="return-reason"
          name="reason"
          rows={4}
          required
          minLength={5}
          maxLength={2000}
          placeholder={r.reasonPlaceholder}
          aria-invalid={state.status === "invalid"}
        />
        {state.status === "invalid" && <p className="field__error">{r.reasonRequired}</p>}
      </div>
      <p className="muted">{r.note}</p>
      <div className="return-actions">
        <button className="btn btn--primary" type="submit" disabled={pending}>
          {pending ? r.sending : r.submit}
        </button>
        <button className="text-link" type="button" onClick={() => setOpen(false)} disabled={pending}>
          {t.common.cancel}
        </button>
      </div>
    </form>
  );
}
