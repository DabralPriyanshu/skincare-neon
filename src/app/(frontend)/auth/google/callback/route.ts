import { timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";

import { fetchProfile, findOrCreateCustomer, googleEnabled, issueLoginToken, redirectUri, safeRedirect } from "@/lib/googleAuth";
import { getPayloadClient } from "@/lib/payload";

const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Google sends the shopper back here: check the attempt, find or create the customer, and sign them in. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const params = request.nextUrl.searchParams;
  const back = (reason: string) => {
    const res = NextResponse.redirect(new URL(`/login?google=${reason}`, origin));
    for (const name of ["g_state", "g_verifier", "g_next"]) res.cookies.delete({ name, path: "/auth/google" });
    return res;
  };

  if (!googleEnabled()) return back("off");
  if (params.get("error")) return back("cancelled"); // the shopper closed or declined Google's screen

  const code = params.get("code");
  const state = params.get("state");
  const savedState = request.cookies.get("g_state")?.value;
  const verifier = request.cookies.get("g_verifier")?.value;
  if (!code || !state || !savedState || !verifier || !sameText(state, savedState)) return back("expired");

  const payload = await getPayloadClient();
  try {
    const profile = await fetchProfile({ code, verifier, redirect: redirectUri(origin) });
    const result = await findOrCreateCustomer(payload, profile);
    if ("error" in result) return back(result.error);

    const { token, exp, cookieName } = await issueLoginToken(payload, result.user);
    const res = NextResponse.redirect(new URL(safeRedirect(request.cookies.get("g_next")?.value), origin));
    res.cookies.set(cookieName, token, {
      httpOnly: true,
      secure: origin.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      expires: new Date(exp * 1000),
    });
    for (const name of ["g_state", "g_verifier", "g_next"]) res.cookies.delete({ name, path: "/auth/google" });
    return res;
  } catch (err) {
    payload.logger.error({ err, msg: "Google sign-in failed" });
    return back("failed");
  }
}
