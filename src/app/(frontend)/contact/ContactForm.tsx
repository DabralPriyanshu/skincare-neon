"use client";

import { useActionState } from "react";

import { useI18n } from "@/i18n/client";

import { sendContactMessage, type ContactState } from "./actions";

const initial: ContactState = { status: "idle" };

export function ContactForm() {
  const { t } = useI18n();
  const s = t.site;
  const [state, action, pending] = useActionState(sendContactMessage, initial);
  const bad = (name: string) => state.status === "invalid" && state.fields?.includes(name);

  if (state.status === "sent") {
    return (
      <p className="notice__text" role="status">
        {s.contactSent}
      </p>
    );
  }

  return (
    <form className="auth-form contact-form" action={action} noValidate>
      {state.status === "failed" && (
        <p className="form-error" role="alert">
          {s.contactFailed}
        </p>
      )}
      <div className="field">
        <label htmlFor="contact-name">{s.contactName}</label>
        <input className="field__input" id="contact-name" name="name" autoComplete="name" required maxLength={120} aria-invalid={bad("name")} />
        {bad("name") && <p className="field__error">{t.auth.nameRequired}</p>}
      </div>
      <div className="field">
        <label htmlFor="contact-email">{s.contactEmail}</label>
        <input className="field__input" id="contact-email" name="email" type="email" autoComplete="email" required maxLength={200} aria-invalid={bad("email")} />
        {bad("email") && <p className="field__error">{t.auth.emailInvalid}</p>}
      </div>
      <div className="field">
        <label htmlFor="contact-message">{s.contactMessage}</label>
        <textarea className="field__input field__textarea" id="contact-message" name="message" rows={6} required maxLength={5000} aria-invalid={bad("message")} />
      </div>
      {/* Hidden from people; bots fill it in. */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={pending}>
        {pending ? s.contactSending : s.contactSend}
      </button>
    </form>
  );
}
