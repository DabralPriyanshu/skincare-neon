"use server";

import { BRAND, CONTACT_EMAIL } from "@/lib/brand";
import { getPayloadClient } from "@/lib/payload";

export type ContactState = { status: "idle" | "sent" | "invalid" | "failed"; fields?: string[] };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends the contact form to the shop's inbox; "Reply" in the mail app answers the shopper. */
export async function sendContactMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const email = String(form.get("email") ?? "").trim().slice(0, 200);
  const message = String(form.get("message") ?? "").trim().slice(0, 5000);

  // Spam bots fill in every field, including this one that people never see.
  if (String(form.get("website") ?? "")) return { status: "sent" };

  const fields = [!name && "name", !EMAIL.test(email) && "email", message.length < 5 && "message"].filter(Boolean) as string[];
  if (fields.length) return { status: "invalid", fields };

  const to = process.env.STORE_NOTIFICATION_EMAIL || CONTACT_EMAIL;
  try {
    const payload = await getPayloadClient();
    await payload.sendEmail({
      to,
      replyTo: email,
      subject: `${BRAND}: message from ${name}`,
      html: `<p><strong>${escape(name)}</strong> (${escape(email)}) wrote via the contact form:</p><p style="white-space:pre-wrap">${escape(message)}</p><p style="color:#777">Reply to this email to answer them directly.</p>`,
    });
    return { status: "sent" };
  } catch (err) {
    console.error("Contact form email failed", err);
    return { status: "failed" };
  }
}
