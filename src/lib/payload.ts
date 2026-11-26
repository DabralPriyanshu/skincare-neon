import configPromise from "@payload-config";
import { cookies, headers } from "next/headers";
import { getPayload } from "payload";

export const getPayloadClient = () => getPayload({ config: configPromise });

/**
 * The logged-in shopper (or admin) for the current page, or null.
 *
 * Payload only accepts the login cookie on same-site requests (CSRF protection), so a shopper who opens
 * "View your order" from Gmail would look logged out. Pages only read data, so here the cookie is passed as a
 * token instead. API calls that change data still go through Payload's own CSRF check.
 */
export async function getCurrentUser() {
  const payload = await getPayloadClient();
  const requestHeaders = new Headers(await headers());
  const token = (await cookies()).get(`${payload.config.cookiePrefix}-token`)?.value;
  if (token && !requestHeaders.has("authorization")) requestHeaders.set("Authorization", `JWT ${token}`);
  const { user } = await payload.auth({ headers: requestHeaders });
  return user;
}
