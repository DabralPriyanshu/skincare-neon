"use client";

import { useState } from "react";

import { useI18n } from "@/i18n/client";
import { ApiError } from "@/lib/apiError";

export type FieldErrors = Record<string, string | undefined>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD = 8;

/** Shared checks and messages for the login, sign-up, reset and account forms. */
export function useAuthForm(action: (values: Record<string, string>) => Promise<void>, check: string[]) {
  const { t } = useI18n();
  const a = t.auth;
  const [fields, setFields] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validate = (v: Record<string, string>): FieldErrors => {
    const found: FieldErrors = {};
    for (const rule of check) {
      if (rule === "name" && !v.name?.trim()) found.name = a.nameRequired;
      if (rule === "email") {
        if (!v.email?.trim()) found.email = a.emailRequired;
        else if (!EMAIL.test(v.email.trim())) found.email = a.emailInvalid;
      }
      if (rule === "password" && !v.password) found.password = a.passwordRequired;
      // "optionalPassword": only checked when the shopper typed something in either box.
      const setting = rule === "newPassword" || (rule === "optionalPassword" && (v.password || v.passwordConfirm));
      if (setting) {
        if (!v.password) found.password = a.passwordRequired;
        else if (v.password.length < MIN_PASSWORD) found.password = a.passwordTooShort;
        if (!v.passwordConfirm) found.passwordConfirm = a.confirmRequired;
        else if (v.password !== v.passwordConfirm) found.passwordConfirm = a.passwordsDontMatch;
      }
    }
    return found;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const values: Record<string, string> = {};
    new FormData(form).forEach((v, k) => (values[k] = String(v)));

    const found = validate(values);
    setFields(found);
    setError(null);
    const first = Object.keys(found)[0];
    if (first) {
      (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }

    setBusy(true);
    try {
      await action({ ...values, email: values.email?.trim() ?? "" });
    } catch (err) {
      const api = err instanceof ApiError ? err : null;
      if (api?.kind === "network") setError(a.network);
      else if (api?.kind === "locked") setError(a.locked);
      else if (api?.kind === "credentials") setError(a.wrongCredentials);
      else if (api?.kind === "token") setError(a.resetExpired);
      else if (api?.fields.includes("email")) setFields({ email: a.emailTaken });
      else if (api?.fields.includes("password")) setFields({ password: a.passwordTooShort });
      else setError(t.common.generic);
    } finally {
      setBusy(false);
    }
  };

  /** Removes a field's message as soon as the shopper starts correcting it. */
  const onInput = (e: React.FormEvent<HTMLFormElement>) => {
    const name = (e.target as HTMLInputElement).name;
    setFields((f) => (f[name] ? { ...f, [name]: undefined } : f));
  };

  return { form: { onSubmit, onInput, noValidate: true }, fields, error, busy };
}
