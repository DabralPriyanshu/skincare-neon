import { NextResponse, type NextRequest } from "next/server";

import { authorizationUrl, googleEnabled, newLoginAttempt, redirectUri, safeRedirect } from "@/lib/googleAuth";

/** "Continue with Google": remembers this attempt in short-lived cookies and sends the shopper to Google. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  if (!googleEnabled()) return NextResponse.redirect(new URL("/login?google=off", origin));

  const { state, verifier, challenge } = newLoginAttempt();
  const res = NextResponse.redirect(authorizationUrl({ state, challenge, redirect: redirectUri(origin) }));
  const cookie = {
    httpOnly: true,
    secure: origin.startsWith("https://"),
    sameSite: "lax" as const,
    path: "/auth/google",
    maxAge: 10 * 60,
  };
  res.cookies.set("g_state", state, cookie);
  res.cookies.set("g_verifier", verifier, cookie);
  res.cookies.set("g_next", safeRedirect(request.nextUrl.searchParams.get("redirect")), cookie);
  return res;
}
