"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getSafeRedirect } from "payload/shared";
import { useEffect, useState } from "react";

import { useI18n } from "@/i18n/client";
import { checkRole } from "@/access";
import { useAuth } from "@/providers/Auth";

import { PasswordField, TextField } from "./Fields";
import { useAuthForm } from "./useAuthForm";

function useRedirect(fallback: string) {
  const params = useSearchParams();
  return getSafeRedirect({ fallbackTo: fallback, redirectTo: params.get("redirect") ?? "" });
}

function FormError({ error }: { error: string | null }) {
  return error ? (
    <p className="form-error" role="alert">
      {error}
    </p>
  ) : null;
}

export function LoginForm() {
  const { t } = useI18n();
  const a = t.auth;
  const { login } = useAuth();
  const router = useRouter();
  const redirect = useRedirect("/account");
  const params = useSearchParams();
  const { form, fields, error, busy } = useAuthForm(
    async ({ email, password }) => {
      const user = await login({ email, password });
      // Admins go to the dashboard unless they were on their way somewhere else.
      if (checkRole(["admin"], user) && !params.get("redirect")) {
        // The dashboard is a separate app shell, so it needs a full page load.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/admin");
        return;
      }
      router.push(redirect);
      router.refresh();
    },
    ["email", "password"],
  );
  const qs = params.toString() ? `?${params}` : "";

  return (
    <form className="auth-form" {...form}>
      <FormError error={error} />
      <TextField name="email" label={a.email} type="email" autoComplete="email" error={fields.email} required />
      <PasswordField name="password" label={a.password} autoComplete="current-password" error={fields.password} required />
      <Link className="text-link" href={`/forgot-password${qs}`}>
        {a.forgot}
      </Link>
      <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
        {busy ? a.loggingIn : a.login}
      </button>
      <p className="muted">
        {a.newHere}{" "}
        <Link className="text-link" href={`/create-account${qs}`}>
          {a.createLink}
        </Link>
      </p>
    </form>
  );
}

export function CreateAccountForm() {
  const { t } = useI18n();
  const a = t.auth;
  const { createAccount } = useAuth();
  const router = useRouter();
  const redirect = useRedirect("/account");
  const params = useSearchParams();
  const { form, fields, error, busy } = useAuthForm(
    async ({ name, email, password }) => {
      await createAccount({ name: name.trim(), email, password });
      router.push(redirect);
      router.refresh();
    },
    ["name", "email", "newPassword"],
  );

  return (
    <form className="auth-form" {...form}>
      <FormError error={error} />
      <TextField name="name" label={a.name} autoComplete="name" error={fields.name} required />
      <TextField name="email" label={a.email} type="email" autoComplete="email" error={fields.email} required />
      <PasswordField name="password" label={a.password} autoComplete="new-password" error={fields.password} help={a.passwordHelp} required />
      <PasswordField name="passwordConfirm" label={a.confirmPassword} autoComplete="new-password" error={fields.passwordConfirm} required />
      <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
        {busy ? a.creating : a.create}
      </button>
      <p className="muted">
        {a.alreadyHave}{" "}
        <Link className="text-link" href={`/login${params.toString() ? `?${params}` : ""}`}>
          {a.login}
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const { t } = useI18n();
  const a = t.auth;
  const { forgotPassword } = useAuth();
  const [sent, setSent] = useState(false);
  const { form, fields, error, busy } = useAuthForm(
    async ({ email }) => {
      await forgotPassword(email);
      setSent(true);
    },
    ["email"],
  );

  if (sent) {
    return (
      <p className="notice__text" role="status">
        {a.resetSent}
      </p>
    );
  }
  return (
    <form className="auth-form" {...form}>
      <FormError error={error} />
      <TextField name="email" label={a.email} type="email" autoComplete="email" error={fields.email} required />
      <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
        {busy ? a.sending : a.send}
      </button>
    </form>
  );
}

export function ResetPasswordForm() {
  const { t } = useI18n();
  const a = t.auth;
  const { resetPassword } = useAuth();
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const { form, fields, error, busy } = useAuthForm(
    async ({ password }) => {
      await resetPassword({ token, password });
      router.push("/account");
      router.refresh();
    },
    ["newPassword"],
  );

  if (!token) return <p className="form-error">{a.incompleteLink}</p>;
  return (
    <form className="auth-form" {...form}>
      <FormError error={error} />
      <PasswordField name="password" label={a.newPassword} autoComplete="new-password" error={fields.password} required />
      <PasswordField name="passwordConfirm" label={a.confirmNewPassword} autoComplete="new-password" error={fields.passwordConfirm} required />
      <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
        {busy ? t.common.saving : a.setPassword}
      </button>
    </form>
  );
}

export function LogoutView() {
  const { t } = useI18n();
  const a = t.auth;
  const { logout } = useAuth();
  const router = useRouter();
  const [done, setDone] = useState(false);
  useEffect(() => {
    logout().finally(() => {
      setDone(true);
      router.refresh();
    });
  }, [logout, router]);
  return (
    <div className="notice" role="status">
      <h1 className="page__title">{done ? a.loggedOut : a.loggingOut}</h1>
      {done && (
        <div className="notice__actions">
          <Link className="btn btn--primary" href="/shop">
            {a.keepShopping}
          </Link>
          <Link className="btn btn--ghost" href="/login">
            {a.loginAgain}
          </Link>
        </div>
      )}
    </div>
  );
}
