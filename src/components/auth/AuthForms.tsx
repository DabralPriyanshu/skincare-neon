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

const GOOGLE_ERRORS = ["cancelled", "expired", "failed", "admin", "unverified", "off"] as const;

/** "Continue with Google" above the email form, plus the reason if a Google sign-in just failed. */
function GoogleSignIn() {
  const { t } = useI18n();
  const g = t.auth.google;
  const params = useSearchParams();
  const reason = params.get("google");
  const message = GOOGLE_ERRORS.includes(reason as (typeof GOOGLE_ERRORS)[number]) ? g.errors[reason as keyof typeof g.errors] : null;
  const redirect = params.get("redirect");
  // A plain link: the sign-in runs on the server and Google's page, so it needs a full page load.
  const href = `/auth/google${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`;
  return (
    <div className="google-signin">
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <a className="btn btn--block btn--lg btn--google" href={href}>
        <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        {g.continue}
      </a>
      <p className="google-signin__or">
        <span>{g.or}</span>
      </p>
    </div>
  );
}

export function LoginForm({ google = false }: { google?: boolean }) {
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
      {google && <GoogleSignIn />}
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

export function CreateAccountForm({ google = false }: { google?: boolean }) {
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
      {google && <GoogleSignIn />}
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
