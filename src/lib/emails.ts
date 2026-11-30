import type { CollectionAfterChangeHook, Payload, PayloadRequest } from "payload";
import Stripe from "stripe";

import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "@/i18n/config";
import type { Media, Order, Product, User, Variant } from "@/payload-types";

import { BRAND } from "./brand";
import { formatCHF } from "./currency";
import { shippingFor } from "./shipping";

const site = () => (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
const escape = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const TEXT = {
  en: {
    hello: "Hello",
    welcomeSubject: "Welcome to {brand}",
    welcome: "Your account is ready. You can now save addresses, check out faster and follow your orders.",
    welcomeButton: "Start shopping",
    resetSubject: "Reset your password",
    reset: "Use the button below to choose a new password. The link works for one hour. If you didn’t ask for this, you can ignore this email.",
    resetButton: "Choose a new password",
    orderSubject: "Order #{id} confirmed",
    order: "Thank you for your order. Your payment was successful and we’re getting it ready.",
    orderButton: "View your order",
    shippedSubject: "Order #{id} has shipped",
    shipped: "Good news: your order is on its way to you.",
    orderNo: "Order #{id}",
    total: "Total paid",
    shipTo: "Shipping to",
    paidWith: "Paid with",
    subtotal: "Subtotal",
    shipping: "Shipping",
    free: "Free",
    qty: "Qty {n}",
    nextTitle: "What happens next",
    next1: "We pack your order within 1–3 working days.",
    next2: "You get an email as soon as it ships.",
    next3: "Swiss Post delivers it to your door.",
    shippedNote: "Swiss Post usually delivers within 1–3 working days.",
    returnSubject: "Return request for order #{id} received",
    returnIntro: "We’ve received your return request. We’ll email you with the next steps, usually within 1–2 working days.",
    returnReason: "Your reason",
    refundedSubject: "Refund for order #{id}",
    refunded: "We’ve refunded your order to the payment method you used. Depending on your bank or card, it can take 5–10 working days to show.",
    cancelledSubject: "Order #{id} cancelled",
    cancelled: "Your order has been cancelled. If you were charged, the money goes back to the payment method you used. Questions? Just reply to this email.",
    perks: "Saved addresses · faster checkout · all your orders in one place",
    picks: "Most-loved formulas",
    shopAll: "Shop all products",
    help: "Questions? Just reply to this email and we’ll help.",
    footer: "Korean skincare, shipped from Switzerland.",
    shop: "Shop",
    orders: "Your orders",
    account: "Your account",
  },
  de: {
    hello: "Hallo",
    welcomeSubject: "Willkommen bei {brand}",
    welcome: "Dein Konto ist bereit. Du kannst jetzt Adressen speichern, schneller bestellen und deine Bestellungen verfolgen.",
    welcomeButton: "Jetzt einkaufen",
    resetSubject: "Passwort zurücksetzen",
    reset: "Wähle über den Button ein neues Passwort. Der Link ist eine Stunde gültig. Falls du das nicht angefordert hast, kannst du diese E-Mail ignorieren.",
    resetButton: "Neues Passwort wählen",
    orderSubject: "Bestellung #{id} bestätigt",
    order: "Vielen Dank für deine Bestellung. Die Zahlung war erfolgreich und wir bereiten alles vor.",
    orderButton: "Bestellung ansehen",
    shippedSubject: "Bestellung #{id} wurde versendet",
    shipped: "Gute Neuigkeiten: Deine Bestellung ist unterwegs zu dir.",
    orderNo: "Bestellung #{id}",
    total: "Bezahlt",
    shipTo: "Lieferung an",
    paidWith: "Bezahlt mit",
    subtotal: "Zwischensumme",
    shipping: "Versand",
    free: "Kostenlos",
    qty: "Menge {n}",
    nextTitle: "So geht es weiter",
    next1: "Wir verpacken deine Bestellung innerhalb von 1–3 Werktagen.",
    next2: "Sobald sie verschickt ist, bekommst du eine E-Mail.",
    next3: "Die Schweizerische Post liefert sie zu dir nach Hause.",
    shippedNote: "Die Post liefert in der Regel innerhalb von 1–3 Werktagen.",
    returnSubject: "Rücksendeanfrage für Bestellung #{id} erhalten",
    returnIntro: "Wir haben deine Rücksendeanfrage erhalten. Wir melden uns per E-Mail mit den nächsten Schritten, meist innerhalb von 1–2 Werktagen.",
    returnReason: "Dein Grund",
    refundedSubject: "Rückerstattung für Bestellung #{id}",
    refunded: "Wir haben den Betrag auf dein ursprüngliches Zahlungsmittel zurückerstattet. Je nach Bank oder Karte kann es 5–10 Werktage dauern, bis er sichtbar ist.",
    cancelledSubject: "Bestellung #{id} storniert",
    cancelled: "Deine Bestellung wurde storniert. Falls du schon belastet wurdest, geht das Geld auf dein ursprüngliches Zahlungsmittel zurück. Fragen? Antworte einfach auf diese E-Mail.",
    perks: "Gespeicherte Adressen · schnellerer Checkout · alle Bestellungen an einem Ort",
    picks: "Unsere Lieblinge",
    shopAll: "Alle Produkte ansehen",
    help: "Fragen? Antworte einfach auf diese E-Mail, wir helfen gern.",
    footer: "Koreanische Hautpflege, versendet aus der Schweiz.",
    shop: "Shop",
    orders: "Deine Bestellungen",
    account: "Dein Konto",
  },
  fr: {
    hello: "Bonjour",
    welcomeSubject: "Bienvenue chez {brand}",
    welcome: "Votre compte est prêt. Vous pouvez enregistrer vos adresses, commander plus vite et suivre vos commandes.",
    welcomeButton: "Découvrir la boutique",
    resetSubject: "Réinitialiser votre mot de passe",
    reset: "Utilisez le bouton ci-dessous pour choisir un nouveau mot de passe. Le lien est valable une heure. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.",
    resetButton: "Choisir un nouveau mot de passe",
    orderSubject: "Commande n° {id} confirmée",
    order: "Merci pour votre commande. Votre paiement a été accepté et nous la préparons.",
    orderButton: "Voir la commande",
    shippedSubject: "La commande n° {id} a été expédiée",
    shipped: "Bonne nouvelle : votre commande est en route.",
    orderNo: "Commande n° {id}",
    total: "Total payé",
    shipTo: "Livraison à",
    paidWith: "Payé par",
    subtotal: "Sous-total",
    shipping: "Livraison",
    free: "Offerte",
    qty: "Qté {n}",
    nextTitle: "La suite",
    next1: "Nous préparons votre commande sous 1 à 3 jours ouvrés.",
    next2: "Vous recevez un e-mail dès son expédition.",
    next3: "La Poste suisse la livre chez vous.",
    shippedNote: "La Poste livre généralement sous 1 à 3 jours ouvrés.",
    returnSubject: "Demande de retour pour la commande n° {id} reçue",
    returnIntro: "Nous avons bien reçu votre demande de retour. Nous vous écrirons avec les prochaines étapes, généralement sous 1 à 2 jours ouvrés.",
    returnReason: "Votre motif",
    refundedSubject: "Remboursement de la commande n° {id}",
    refunded: "Nous avons remboursé votre commande sur le moyen de paiement utilisé. Selon votre banque ou carte, cela peut prendre 5 à 10 jours ouvrés.",
    cancelledSubject: "Commande n° {id} annulée",
    cancelled: "Votre commande a été annulée. Si vous avez été débité, le montant sera remboursé sur le moyen de paiement utilisé. Une question ? Répondez simplement à cet e-mail.",
    perks: "Adresses enregistrées · commande plus rapide · toutes vos commandes au même endroit",
    picks: "Nos incontournables",
    shopAll: "Voir tous les produits",
    help: "Une question ? Répondez simplement à cet e-mail.",
    footer: "Soins coréens, expédiés depuis la Suisse.",
    shop: "Boutique",
    orders: "Vos commandes",
    account: "Votre compte",
  },
  it: {
    hello: "Ciao",
    welcomeSubject: "Benvenuto/a da {brand}",
    welcome: "Il tuo account è pronto. Ora puoi salvare indirizzi, completare gli acquisti più velocemente e seguire i tuoi ordini.",
    welcomeButton: "Inizia lo shopping",
    resetSubject: "Reimposta la password",
    reset: "Usa il pulsante qui sotto per scegliere una nuova password. Il link è valido per un’ora. Se non l’hai richiesto tu, puoi ignorare questa e-mail.",
    resetButton: "Scegli una nuova password",
    orderSubject: "Ordine n. {id} confermato",
    order: "Grazie per il tuo ordine. Il pagamento è andato a buon fine e lo stiamo preparando.",
    orderButton: "Vedi il tuo ordine",
    shippedSubject: "L’ordine n. {id} è stato spedito",
    shipped: "Buone notizie: il tuo ordine è in viaggio verso di te.",
    orderNo: "Ordine n. {id}",
    total: "Totale pagato",
    shipTo: "Spedizione a",
    paidWith: "Pagato con",
    subtotal: "Subtotale",
    shipping: "Spedizione",
    free: "Gratuita",
    qty: "Qtà {n}",
    nextTitle: "Cosa succede ora",
    next1: "Prepariamo il tuo ordine entro 1–3 giorni lavorativi.",
    next2: "Ricevi un’e-mail non appena viene spedito.",
    next3: "La Posta Svizzera lo consegna a casa tua.",
    shippedNote: "La Posta Svizzera consegna di solito entro 1–3 giorni lavorativi.",
    returnSubject: "Richiesta di reso per l’ordine n. {id} ricevuta",
    returnIntro: "Abbiamo ricevuto la tua richiesta di reso. Ti scriveremo con i passi successivi, di solito entro 1–2 giorni lavorativi.",
    returnReason: "Il tuo motivo",
    refundedSubject: "Rimborso dell’ordine n. {id}",
    refunded: "Abbiamo rimborsato il tuo ordine sul metodo di pagamento che hai usato. A seconda della banca o della carta, possono volerci 5–10 giorni lavorativi prima che sia visibile.",
    cancelledSubject: "Ordine n. {id} annullato",
    cancelled: "Il tuo ordine è stato annullato. Se ti è stato addebitato l’importo, verrà restituito sul metodo di pagamento che hai usato. Domande? Rispondi semplicemente a questa e-mail.",
    perks: "Indirizzi salvati · acquisti più veloci · tutti i tuoi ordini in un unico posto",
    picks: "Le formule più amate",
    shopAll: "Scopri tutti i prodotti",
    help: "Domande? Rispondi semplicemente a questa e-mail e ti aiuteremo.",
    footer: "Skincare coreana, spedita dalla Svizzera.",
    shop: "Negozio",
    orders: "I tuoi ordini",
    account: "Il tuo account",
  },
} satisfies Record<Locale, Record<string, string>>;

const fill = (text: string, values: Record<string, unknown>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** The shopper's language, from the cookie set by the shop's language picker. */
function localeOf(req?: Partial<PayloadRequest> | null): Locale {
  const cookie = req?.headers?.get?.("cookie") ?? "";
  const value = cookie.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([a-z]{2})`))?.[1];
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

type Layout = { locale: Locale; title: string; body: string; button?: { label: string; href: string }; footer?: boolean };

const PINK_LINE = "1px solid #f8cadb";

/** Absolute image address; Gmail and other mail apps can't load relative paths. */
function imageURL(media: number | Media | null | undefined): string | undefined {
  if (!media || typeof media !== "object" || !media.url) return undefined;
  return /^https?:\/\//.test(media.url) ? media.url : `${site()}${media.url}`;
}

function firstImage(product: Product | null) {
  return imageURL(product?.gallery?.[0]?.image);
}

const productLink = (product: Product) => `${site()}/products/${encodeURIComponent(product.slug)}`;

function thumb(src: string | undefined, alt: string, size: number) {
  return src
    ? `<img src="${escape(src)}" width="${size}" height="${size}" alt="${escape(alt)}" style="display:block;width:${size}px;height:${size}px;object-fit:contain;border-radius:12px;background:#fff1f6;border:0">`
    : `<div style="width:${size}px;height:${size}px;border-radius:12px;background:#fff1f6"></div>`;
}

function footerHTML(locale: Locale) {
  const t = TEXT[locale];
  const link = (href: string, label: string) =>
    `<a href="${escape(href)}" style="color:#111111;font-weight:600;text-decoration:underline">${escape(label)}</a>`;
  return `<tr><td style="padding:22px 32px 28px;border-top:${PINK_LINE};font-size:13px;color:#595959">
<p style="margin:0 0 10px">${escape(t.help)}</p>
<p style="margin:0 0 10px">${link(`${site()}/shop`, t.shop)} &nbsp;·&nbsp; ${link(`${site()}/orders`, t.orders)} &nbsp;·&nbsp; ${link(`${site()}/account`, t.account)}</p>
<p style="margin:0">${escape(BRAND)} · ${escape(t.footer)}</p></td></tr>`;
}

function layout({ locale, title, body, button, footer = true }: Layout) {
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px 12px;background:#fff1f6;font-family:'Red Hat Display','Helvetica Neue',Arial,sans-serif;color:#111111;line-height:1.6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:${PINK_LINE};border-radius:24px">
<tr><td style="padding:28px 32px 0;font-size:20px;font-weight:700"><a href="${escape(site())}" style="color:#111111;text-decoration:none">${escape(BRAND)}</a><span style="color:#d81b60;font-size:13px;font-weight:500;padding-left:10px" lang="ko">한국 스킨케어</span></td></tr>
<tr><td style="padding:20px 32px 32px"><h1 style="margin:0 0 14px;font-size:24px;line-height:1.25">${escape(title)}</h1>${body}
${button ? `<p style="margin:26px 0 0"><a href="${escape(button.href)}" style="display:inline-block;padding:13px 26px;background:#111111;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:600">${escape(button.label)}</a></p>` : ""}
</td></tr>${footer ? footerHTML(locale) : ""}</table></td></tr></table></body></html>`;
}

/** Products to show in the welcome email: the homepage picks, else bestsellers, else the newest. */
async function featuredProducts(payload: Payload, locale: Locale): Promise<Product[]> {
  const published = { _status: { equals: "published" } } as const;
  try {
    const home = (await payload.findGlobal({ slug: "home", depth: 2, locale, overrideAccess: true })) as {
      bestsellers?: (number | Product)[] | null;
    };
    const picks = (home.bestsellers ?? []).filter((p): p is Product => typeof p === "object" && p?._status === "published");
    if (picks.length >= 2) return picks.slice(0, 4);
    const tagged = await payload.find({
      collection: "products",
      where: { and: [published, { badge: { equals: "bestseller" } }] },
      depth: 1,
      limit: 4,
      locale,
      overrideAccess: true,
    });
    if (tagged.docs.length >= 2) return tagged.docs;
    const newest = await payload.find({ collection: "products", where: published, sort: "-createdAt", depth: 1, limit: 4, locale, overrideAccess: true });
    return newest.docs;
  } catch (err) {
    payload.logger.warn({ err, msg: "Could not load products for the welcome email" });
    return [];
  }
}

function productGrid(products: Product[]) {
  if (!products.length) return "";
  const cell = (p: Product) =>
    `<td width="50%" valign="top" style="padding:8px"><a href="${escape(productLink(p))}" style="color:#111111;text-decoration:none;display:block">
${
      firstImage(p)
        ? `<img src="${escape(firstImage(p))}" width="230" alt="${escape(p.title)}" style="display:block;width:100%;max-width:230px;height:auto;border-radius:14px;background:#fff1f6;border:0">`
        : `<div style="width:100%;height:160px;border-radius:14px;background:#fff1f6"></div>`
    }
<p style="margin:10px 0 2px;font-size:15px;font-weight:600;line-height:1.3">${escape(p.title)}</p>
${p.tagline ? `<p style="margin:0;font-size:13px;color:#595959">${escape(p.tagline)}</p>` : ""}
${typeof p.priceInCHF === "number" ? `<p style="margin:6px 0 0;font-size:14px;font-weight:600">${escape(formatCHF(p.priceInCHF))}</p>` : ""}
</a></td>`;
  const rows: string[] = [];
  for (let i = 0; i < products.length; i += 2) {
    rows.push(`<tr>${cell(products[i])}${products[i + 1] ? cell(products[i + 1]) : '<td width="50%"></td>'}</tr>`);
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 -8px">${rows.join("")}</table>`;
}

/**
 * Runs after the response, so a slow mail server never holds up a sign-up or a checkout, and nothing is sent
 * before the order is saved. A mail problem is logged and never breaks the request.
 */
async function sendLater(payload: Payload, job: () => Promise<unknown>) {
  const run = async () => {
    try {
      await job();
    } catch (err) {
      payload.logger.error({ err, msg: "Could not send email" });
    }
  };
  try {
    const { after } = await import("next/server.js");
    after(run);
  } catch {
    await run(); // outside a web request (scripts)
  }
}

/** Welcome email for new accounts. */
export const sendWelcomeEmail: CollectionAfterChangeHook<User> = async ({ doc, operation, req, context }) => {
  if (operation !== "create" || context.skipWelcomeEmail || !doc.email) return doc;
  const { payload } = req;
  const locale = localeOf(req);
  const t = TEXT[locale];
  const { email, name } = doc;
  const alertTo = process.env.STORE_NOTIFICATION_EMAIL;
  await sendLater(payload, async () => {
    const products = await featuredProducts(payload, locale);
    const jobs: Promise<unknown>[] = [
      payload.sendEmail({
        to: email,
        subject: fill(t.welcomeSubject, { brand: BRAND }),
        html: layout({
          locale,
          title: name ? `${t.hello} ${name}` : t.hello,
          body: `<p style="margin:0 0 10px">${escape(t.welcome)}</p>
<p style="margin:0 0 24px;padding:12px 16px;background:#fff1f6;border-radius:14px;font-size:14px">${escape(t.perks)}</p>
<p style="margin:0 0 20px"><a href="${escape(`${site()}/shop`)}" style="display:inline-block;padding:13px 26px;background:#111111;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:600">${escape(t.welcomeButton)}</a></p>
${products.length ? `<h2 style="margin:28px 0 8px;font-size:18px">${escape(t.picks)}</h2>${productGrid(products)}
<p style="margin:16px 0 0"><a href="${escape(`${site()}/shop`)}" style="color:#111111;font-weight:600">${escape(t.shopAll)} →</a></p>` : ""}`,
        }),
      }),
    ];
    if (alertTo) {
      jobs.push(
        payload.sendEmail({
          to: alertTo,
          subject: `New account: ${email}`,
          html: layout({
            locale: "en",
            title: "New customer account",
            body: `<p style="margin:0">${escape(name || "A shopper")} (${escape(email)}) just created an account.</p>`,
            button: { label: "Open in admin", href: `${site()}/admin/collections/users/${doc.id}` },
            footer: false,
          }),
        }),
      );
    }
    // One failed email must not stop the other.
    for (const result of await Promise.allSettled(jobs)) {
      if (result.status === "rejected") payload.logger.error({ err: result.reason, msg: "Could not send account email" });
    }
  });
  return doc;
};

/** Password reset email; the link opens the shop's own reset page. */
export const resetPasswordEmail = {
  subject: (args?: { req?: PayloadRequest }) => `${BRAND}: ${TEXT[localeOf(args?.req)].resetSubject}`,
  html: (args?: { req?: PayloadRequest; token?: string }) => {
    const locale = localeOf(args?.req);
    const t = TEXT[locale];
    return layout({
      locale,
      title: t.resetSubject,
      body: `<p style="margin:0">${escape(t.reset)}</p>`,
      button: { label: t.resetButton, href: `${site()}/reset-password?token=${encodeURIComponent(args?.token ?? "")}` },
    });
  },
};

/** "Visa •••• 4242" or "TWINT", read from Stripe. Undefined when it can't be found; the email is sent anyway. */
async function paymentMethodOf(payload: Payload, orderID: number): Promise<string | undefined> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key === "sk_test_") return undefined;
  try {
    const { docs } = await payload.find({
      collection: "transactions",
      where: { order: { equals: orderID } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    });
    const intentID = docs[0]?.stripe?.paymentIntentID;
    if (!intentID) return undefined;
    const intent = await new Stripe(key).paymentIntents.retrieve(intentID, { expand: ["latest_charge"] });
    const details = typeof intent.latest_charge === "object" ? intent.latest_charge?.payment_method_details : null;
    if (details?.card) {
      const brand = details.card.brand ? details.card.brand[0].toUpperCase() + details.card.brand.slice(1) : "Card";
      return details.card.last4 ? `${brand} •••• ${details.card.last4}` : brand;
    }
    if (details?.type === "twint") return "TWINT";
    return details?.type;
  } catch (err) {
    payload.logger.warn({ err, msg: "Could not read the payment method for the order email" });
    return undefined;
  }
}

function orderBody(order: Order, locale: Locale, intro: string, opts: { payment?: string; next?: "created" | "shipped" } = {}) {
  const t = TEXT[locale];
  const lines = (order.items ?? []).map((item) => {
    const product = item.product && typeof item.product === "object" ? (item.product as Product) : null;
    const variant = item.variant && typeof item.variant === "object" ? (item.variant as Variant) : null;
    const unit = variant?.priceInCHF ?? product?.priceInCHF;
    return { product, variant, quantity: item.quantity ?? 1, unit: typeof unit === "number" ? unit : undefined };
  });
  // Line prices come from the current catalogue; only show them when they still add up to what was paid.
  const sum = lines.reduce((total, l) => total + (l.unit ?? NaN) * l.quantity, 0);
  const shipping = Number.isFinite(sum) ? shippingFor(sum) : undefined;
  const showPrices = shipping !== undefined && sum + shipping === order.amount;

  const rows = lines
    .map(({ product, variant, quantity, unit }) => {
      const name = product?.title ?? "";
      const meta = [variant?.title ?? product?.size, fill(t.qty, { n: quantity })].filter(Boolean).join(" · ");
      const title = product ? `<a href="${escape(productLink(product))}" style="color:#111111;text-decoration:none">${escape(name)}</a>` : escape(name);
      return `<tr><td width="76" valign="top" style="padding:12px 0;border-bottom:${PINK_LINE}">${thumb(firstImage(product), name, 64)}</td>
<td valign="top" style="padding:12px 12px;border-bottom:${PINK_LINE}"><p style="margin:0;font-weight:600;line-height:1.35">${title}</p><p style="margin:2px 0 0;font-size:13px;color:#595959">${escape(meta)}</p></td>
<td align="right" valign="top" style="padding:12px 0;border-bottom:${PINK_LINE};white-space:nowrap;font-weight:600">${showPrices && unit !== undefined ? escape(formatCHF(unit * quantity)) : ""}</td></tr>`;
    })
    .join("");

  const total = (label: string, value: string, strong = false) =>
    `<tr><td colspan="2" style="padding:4px 0;${strong ? "font-weight:700;font-size:16px" : "color:#595959"}">${escape(label)}</td><td align="right" style="padding:4px 0;white-space:nowrap;${strong ? "font-weight:700;font-size:16px" : ""}">${escape(value)}</td></tr>`;
  const totals = `<tr><td colspan="3" style="padding:8px 0 0"></td></tr>
${showPrices ? total(t.subtotal, formatCHF(sum)) : ""}${showPrices ? total(t.shipping, shipping ? formatCHF(shipping) : t.free) : ""}${total(t.total, formatCHF(order.amount), true)}${opts.payment ? total(t.paidWith, opts.payment) : ""}`;

  const a = order.shippingAddress;
  const address = a
    ? [
        [a.firstName, a.lastName].filter(Boolean).join(" "),
        a.addressLine1,
        a.addressLine2,
        [a.postalCode, a.city].filter(Boolean).join(" "),
        a.country,
      ]
        .filter(Boolean)
        .map(escape)
        .join("<br>")
    : "";

  const steps =
    opts.next === "created"
      ? `<h2 style="margin:26px 0 10px;font-size:17px">${escape(t.nextTitle)}</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${[t.next1, t.next2, t.next3]
          .map(
            (step, i) =>
              `<tr><td width="34" valign="top" style="padding:4px 0"><span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:999px;background:#fde4ee;color:#d81b60;font-weight:700;font-size:13px">${i + 1}</span></td><td style="padding:4px 0">${escape(step)}</td></tr>`,
          )
          .join("")}</table>`
      : opts.next === "shipped"
        ? `<p style="margin:18px 0 0;padding:12px 16px;background:#fff1f6;border-radius:14px;font-size:14px">${escape(t.shippedNote)}</p>`
        : "";

  return `<p style="margin:0 0 18px">${escape(intro)}</p><p style="margin:0 0 4px;font-weight:700">${escape(fill(t.orderNo, { id: order.id }))}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:${PINK_LINE}">${rows}${totals}</table>
${address ? `<p style="margin:20px 0 4px;font-weight:700">${escape(t.shipTo)}</p><p style="margin:0">${address}</p>` : ""}${steps}`;
}

/**
 * A shopper asked to return an order: the shop gets the request (Reply answers the shopper) and the shopper
 * gets a confirmation. Throws when the shop's email can't be sent, so the shopper is told to try again.
 */
export async function sendReturnEmails(payload: Payload, order: Order, reason: string, locale: Locale) {
  const t = TEXT[locale];
  const customer = order.customer && typeof order.customer === "object" ? order.customer : null;
  const to = order.customerEmail || customer?.email || undefined;
  const shop = process.env.STORE_NOTIFICATION_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!shop) throw new Error("No shop address: set STORE_NOTIFICATION_EMAIL.");
  const reasonHTML = `<p style="margin:0 0 18px;padding:12px 16px;background:#fff1f6;border-radius:14px;white-space:pre-wrap">${escape(reason)}</p>`;

  await payload.sendEmail({
    to: shop,
    ...(to ? { replyTo: to } : {}),
    subject: `Return request: order #${order.id}`,
    html: layout({
      locale: "en",
      title: `Return request for order #${order.id}`,
      body:
        `<p style="margin:0 0 10px">${escape(to ?? "A customer")} asked to return this order. Reply to this email to answer them.</p>` +
        `<p style="margin:0 0 4px;font-weight:700">Reason</p>${reasonHTML}` +
        orderBody(order, "en", "Order details:"),
      button: { label: "Open in admin", href: `${site()}/admin/collections/orders/${order.id}` },
      footer: false,
    }),
  });

  if (to) {
    const subject = fill(t.returnSubject, { id: order.id });
    try {
      await payload.sendEmail({
        to,
        subject: `${BRAND}: ${subject}`,
        html: layout({
          locale,
          title: subject,
          body: `<p style="margin:0 0 18px">${escape(t.returnIntro)}</p><p style="margin:0 0 4px;font-weight:700">${escape(t.returnReason)}</p>${reasonHTML}${orderBody(order, locale, "")}`,
        }),
      });
    } catch (err) {
      // The shop already has the request; a missing confirmation shouldn't make the shopper send it twice.
      payload.logger.error({ err, msg: "Could not send return confirmation" });
    }
  }
}

/**
 * Order confirmation + shop alert when an order is created; then one email to the shopper each time an admin
 * moves the order to Completed (shipped), Refunded or Cancelled.
 */
export const sendOrderEmails: CollectionAfterChangeHook<Order> = async ({ doc, previousDoc, operation, req }) => {
  const created = operation === "create";
  const changedTo = (status: NonNullable<Order["status"]>) => operation === "update" && doc.status === status && previousDoc?.status !== status;
  const update = changedTo("completed") ? "shipped" : changedTo("refunded") ? "refunded" : changedTo("cancelled") ? "cancelled" : null;
  if (!created && !update) return doc;

  const { payload } = req;
  // "Shipped" is triggered by an admin, whose own language says nothing about the shopper's.
  const locale = created ? localeOf(req) : DEFAULT_LOCALE;
  const t = TEXT[locale];

  await sendLater(payload, async () => {
    const order = await payload.findByID({ collection: "orders", id: doc.id, depth: 2, locale, overrideAccess: true });
    const customer = order.customer && typeof order.customer === "object" ? order.customer : null;
    const to = order.customerEmail || customer?.email;
    const payment = created ? await paymentMethodOf(payload, order.id) : undefined;
    const href = `${site()}/orders/${order.id}${order.customerEmail ? `?email=${encodeURIComponent(order.customerEmail)}&accessToken=${order.accessToken}` : ""}`;

    const jobs: Promise<unknown>[] = [];
    if (to) {
      const kind = created ? "order" : update!;
      const subject = fill(t[`${kind}Subject`], { id: order.id });
      const next = created ? "created" : update === "shipped" ? "shipped" : undefined;
      jobs.push(
        payload.sendEmail({
          to,
          subject: `${BRAND}: ${subject}`,
          html: layout({
            locale,
            title: subject,
            body: orderBody(order, locale, t[kind], { payment, next }),
            button: { label: t.orderButton, href },
          }),
        }),
      );
    }
    if (created && process.env.STORE_NOTIFICATION_EMAIL) {
      jobs.push(
        payload.sendEmail({
          to: process.env.STORE_NOTIFICATION_EMAIL,
          subject: `New order #${order.id} (${formatCHF(order.amount)})`,
          html: layout({
            locale: "en",
            title: `New order #${order.id}`,
            body: orderBody(order, "en", `A new order was paid by ${to ?? "a guest"}.`, { payment }),
            button: { label: "Open in admin", href: `${site()}/admin/collections/orders/${order.id}` },
            footer: false,
          }),
        }),
      );
    }
    // One failed email must not stop the other.
    for (const result of await Promise.allSettled(jobs)) {
      if (result.status === "rejected") payload.logger.error({ err: result.reason, msg: "Could not send order email" });
    }
  });
  return doc;
};
