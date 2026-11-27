import { createHash, randomBytes, randomUUID } from "crypto";
import { getFieldsToSign, jwtSign, type Payload } from "payload";

import { checkRole } from "@/access";
import type { User } from "@/payload-types";

/**
 * "Continue with Google" for shoppers (OpenID Connect, authorisation-code flow with PKCE).
 * Admin accounts keep signing in with their password only.
 */

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/** Must match an "Authorised redirect URI" in Google Cloud exactly, so it's built from the site address. */
export function redirectUri(requestOrigin: string) {
  const site = (process.env.NEXT_PUBLIC_SERVER_URL || requestOrigin).trim().replace(/\/+$/, "");
  return `${site}/auth/google/callback`;
}

const base64url = (buf: Buffer) => buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function newLoginAttempt() {
  const state = base64url(randomBytes(24));
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  return { state, verifier, challenge };
}

export function authorizationUrl({ state, challenge, redirect }: { state: string; challenge: string; redirect: string }) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirect,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return `${AUTH_URL}?${params}`;
}

export type GoogleProfile = { sub: string; email: string; emailVerified: boolean; name?: string };

/** Swaps Google's one-time code for the shopper's verified Google profile. */
export async function fetchProfile({ code, verifier, redirect }: { code: string; verifier: string; redirect: string }): Promise<GoogleProfile> {
  const tokenRes = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirect,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!tokenRes.ok) throw new Error(`Google token exchange failed (${tokenRes.status}): ${await tokenRes.text()}`);
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) throw new Error("Google returned no access token.");

  const infoRes = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!infoRes.ok) throw new Error(`Google profile request failed (${infoRes.status}).`);
  const info = (await infoRes.json()) as { sub?: string; email?: string; email_verified?: boolean; name?: string };
  if (!info.sub || !info.email) throw new Error("Google returned no account ID or email.");
  return { sub: info.sub, email: info.email.trim().toLowerCase(), emailVerified: info.email_verified === true, name: info.name };
}

export type LinkResult = { user: User; created: boolean } | { error: "unverified" | "admin" };

/**
 * The customer for this Google account: the one already linked to it, else the account with the same
 * (Google-verified) email, which is then linked; else a new customer account.
 */
export async function findOrCreateCustomer(payload: Payload, profile: GoogleProfile): Promise<LinkResult> {
  if (!profile.emailVerified) return { error: "unverified" };

  const byGoogle = await payload.find({ collection: "users", where: { googleId: { equals: profile.sub } }, limit: 1, depth: 0, overrideAccess: true });
  let user = byGoogle.docs[0] as User | undefined;

  if (!user) {
    const byEmail = await payload.find({ collection: "users", where: { email: { equals: profile.email } }, limit: 1, depth: 0, overrideAccess: true });
    user = byEmail.docs[0] as User | undefined;
    if (user && !checkRole(["admin"], user)) {
      user = (await payload.update({ collection: "users", id: user.id, data: { googleId: profile.sub }, depth: 0, overrideAccess: true })) as User;
    }
  }
  if (user && checkRole(["admin"], user)) return { error: "admin" };
  if (user) return { user, created: false };

  // New customer. Payload accounts need a password; this random one is never shown, and the customer can
  // set their own any time with "Forgot password".
  const created = (await payload.create({
    collection: "users",
    data: { email: profile.email, name: profile.name, password: randomBytes(32).toString("hex"), googleId: profile.sub },
    depth: 0,
    overrideAccess: true,
  })) as User;
  return { user: created, created: true };
}

/** Signs the customer in exactly as a password login would: a new session plus the signed login token. */
export async function issueLoginToken(payload: Payload, user: User) {
  const collectionConfig = payload.collections.users.config;
  const { tokenExpiration, useSessions } = collectionConfig.auth;
  let sid: string | undefined;

  if (useSessions) {
    const full = (await payload.findByID({ collection: "users", id: user.id, depth: 0, overrideAccess: true, showHiddenFields: true })) as User & {
      sessions?: { id: string; createdAt: string | Date; expiresAt: string | Date }[] | null;
    };
    const now = new Date();
    sid = randomUUID();
    const sessions = [
      ...(full.sessions ?? []).filter((s) => new Date(s.expiresAt) > now),
      { id: sid, createdAt: now, expiresAt: new Date(now.getTime() + tokenExpiration * 1000) },
    ];
    await payload.db.updateOne({ collection: "users", id: user.id, data: { sessions, updatedAt: null } as never, returning: false });
  }

  const fieldsToSign = getFieldsToSign({ collectionConfig, email: user.email, sid, user: { ...user, collection: "users" } as never });
  const { token, exp } = await jwtSign({ fieldsToSign, secret: payload.secret, tokenExpiration });
  return { token, exp, cookieName: `${payload.config.cookiePrefix}-token` };
}

/** Only same-site paths, so the login can't be used to bounce people to another website. */
export function safeRedirect(value: string | null | undefined, fallback = "/account") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
