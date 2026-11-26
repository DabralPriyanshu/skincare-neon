"use server";

import { revalidatePath } from "next/cache";
import type { Where } from "payload";

import { getLocale } from "@/i18n/server";
import { sendReturnEmails } from "@/lib/emails";
import { getCurrentUser, getPayloadClient } from "@/lib/payload";
import { returnState } from "@/lib/returns";
import type { Order } from "@/payload-types";

export type ReturnFormState = { status: "idle" | "sent" | "invalid" | "closed" | "failed" };

/**
 * A shopper asks to return a shipped order within the return window. The same ownership rule as the
 * order page applies: their own account, or the private link (email + access token) from their emails.
 */
export async function requestReturn(_prev: ReturnFormState, form: FormData): Promise<ReturnFormState> {
  const id = String(form.get("orderId") ?? "");
  const email = String(form.get("email") ?? "");
  const accessToken = String(form.get("accessToken") ?? "");
  const reason = String(form.get("reason") ?? "").trim().slice(0, 2000);

  if (!/^\d+$/.test(id)) return { status: "failed" };
  if (reason.length < 5) return { status: "invalid" };

  const user = await getCurrentUser();
  const owner: Where[] = [];
  if (user) owner.push({ customer: { equals: user.id } });
  if (accessToken) owner.push({ and: [{ accessToken: { equals: accessToken } }, ...(email ? [{ customerEmail: { equals: email } }] : [])] });
  if (!owner.length) return { status: "failed" };

  const { locale } = await getLocale();
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "orders",
    where: { and: [{ id: { equals: Number(id) } }, { or: owner }] },
    depth: 2,
    limit: 1,
    locale,
    overrideAccess: true,
  });
  const order = docs[0] as Order | undefined;
  if (!order) return { status: "failed" };

  const state = returnState(order);
  if (state === "requested") return { status: "sent" };
  if (state !== "open") return { status: "closed" };

  try {
    // Email first: if the shop can't be told, nothing is saved and the shopper can try again.
    await sendReturnEmails(payload, order, reason, locale);
  } catch (err) {
    payload.logger.error({ err, msg: "Could not send return request" });
    return { status: "failed" };
  }

  await payload.update({
    collection: "orders",
    id: order.id,
    data: { returnRequestedAt: new Date().toISOString(), returnReason: reason },
    overrideAccess: true,
  });
  revalidatePath(`/orders/${order.id}`);
  return { status: "sent" };
}
