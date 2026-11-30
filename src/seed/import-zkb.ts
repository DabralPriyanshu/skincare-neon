/**
 * One-off import of the client's catalogue from the Zürich K Beauty demo (Base44), saved in seed-data/zkb/.
 *   DRY_RUN=1 npx payload run src/seed/import-zkb.ts   → prints the plan, changes nothing
 *   npx payload run src/seed/import-zkb.ts             → imports
 *
 * - Brands: created once (by slug); existing products get their brand from their name.
 * - Products: new ones are created with their photos (uploaded to the media library / Cloudinary).
 *   Products the shop already had keep their record; they take the demo's price, texts and photo.
 * - The three routine-set products are unpublished (the client asked to remove them).
 * - Pages (About, Guide, legal) and FAQ are created from the demo's texts.
 * Safe to run again: anything already imported is skipped.
 */
import config from "@payload-config";
import { convertHTMLToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { Window } from "happy-dom";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPayload, type Payload } from "payload";
import sharp from "sharp";

type Locale = "de" | "fr" | "en";
const DRY = Boolean(process.env.DRY_RUN);
const dir = path.resolve(process.cwd(), "seed-data/zkb");
const read = async <T>(file: string) => JSON.parse(await readFile(path.join(dir, file), "utf8")) as T;

const payload: Payload = await getPayload({ config });
const log = (msg: string) => console.log(`[import] ${msg}`);

// ───────────── helpers ─────────────
const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const words = (s: string) =>
  new Set(
    s
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !/^\d+(ml|g|pads?)?$/.test(w)),
  );

/** Brand names as the shop shows them (the demo's spelling, with its typos fixed). */
const BRAND_FIX: Record<string, string> = { "Round lap": "Round Lab", "NizNoT 04": "NizNoT" };
const brandName = (raw: string) => BRAND_FIX[clean(raw)] ?? clean(raw);
const ORIGIN: Record<Locale, string> = { de: "Südkorea", fr: "Corée du Sud", en: "South Korea" };

/** Brands of the products the shop already had (matched on the start of the product name). */
const EXISTING_BRANDS = [
  "Mise en Scène", "Dr.FORHAIR", "Lador", "AROMATICA", "Labo-H", "ILLIYOON", "Dr. Althea", "Purito Seoul", "COSRX",
  "Some By Mi", "Round Lab", "LAGOM", "b:plain", "JIPU", "Innisfree", "Mixsoon", "Anua", "Beauty of Joseon", "Torriden",
  "Medicube", "Laneige", "Merikit", "MEDIHEAL", "Abib",
];
const brandOfTitle = (title: string) => {
  const t = title.toLowerCase().replace(/\s+/g, " ");
  const alias: Record<string, string> = { purito: "Purito Seoul", "dr.forhair": "Dr.FORHAIR" };
  for (const [prefix, name] of Object.entries(alias)) if (t.startsWith(prefix)) return name;
  return EXISTING_BRANDS.find((b) => t.startsWith(b.toLowerCase()));
};

/** Shop category for a demo product (the demo's "face care" bucket is split by product type). */
function categorySlug(category: string, name: string) {
  const n = name.toLowerCase();
  const direct: Record<string, string> = {
    Haarpflege: "hair", "Körperpflege": "body", Lippenpflege: "lips", Sonnenschutz: "suncare", Reinigung: "cleansers",
    Toner: "toners", Essence: "toners", Serum: "serums", Augenpflege: "eyes", Feuchtigkeitspflege: "moisturisers",
  };
  if (direct[category]) return direct[category];
  if (/clean|foam|wash|balm|reinigung/.test(n)) return "cleansers";
  if (/mask|patch|wrapping/.test(n)) return "treatments";
  if (/sun|spf/.test(n)) return "suncare";
  if (/toner|pad|essence|water/.test(n)) return "toners";
  if (/serum|ampoule|booster|reedle|oil/.test(n)) return "serums";
  return "moisturisers";
}

/** Downloads a photo and stores it in the media library (Cloudinary when configured), as a WebP. */
async function uploadPhoto(url: string, name: string, alt: string) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`photo ${res.status} ${url}`);
  const input = Buffer.from(await res.arrayBuffer());
  const img = sharp(input).rotate();
  const meta = await img.metadata();
  // Never enlarge (that only blurs); cap very large photos at 1600 px.
  const data = await img
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
  const doc = await payload.create({
    collection: "media",
    data: { alt },
    file: { data, mimetype: "image/webp", name: `${name}.webp`, size: data.length },
    overrideAccess: true,
  });
  return { id: doc.id, width: meta.width ?? 0 };
}

const htmlToRichText = async (html: string) => {
  const editorConfig = await editorConfigFactory.default({ config: payload.config });
  class JSDOM {
    window: { document: Document };
    constructor(markup: string) {
      const w = new Window();
      w.document.body.innerHTML = markup;
      this.window = { document: w.document as unknown as Document };
    }
  }
  return convertHTMLToLexical({ editorConfig, html: html.replace(/<div class="legal-content">|<\/div>/g, ""), JSDOM });
};

// ───────────── data ─────────────
type DemoProduct = {
  name: string; slug: string; brand: string; category: string;
  short_description_de: string; short_description_fr: string; short_description_en: string;
  description_de: string; description_fr: string; description_en: string;
  application_de: string; application_fr: string; application_en: string;
  ingredients: string; volume: string; price: number; stock: number | null; min_stock: number | null;
  images: string[]; status: string;
};
type DemoBrand = { name: string; slug: string; is_active: boolean };
type DemoFaq = { question: string; answer: string; question_fr: string; answer_fr: string; question_en: string; answer_en: string; category: string; sort_order: number; is_active: boolean };
type DemoPage = { key: string; title: string; subtitle: string | null; content: string; extra: Record<string, unknown> | null };

const demoProducts = (await read<DemoProduct[]>("products.json")).filter((p) => p.status === "published");
const demoBrands = (await read<DemoBrand[]>("brands.json")).filter((b) => b.is_active);
const demoFaq = (await read<DemoFaq[]>("faq.json")).filter((f) => f.is_active);
const demoPages = await read<DemoPage[]>("pages.json");

// ───────────── 1. categories (one new: eye care) ─────────────
const categories = await payload.find({ collection: "categories", limit: 100, depth: 0, overrideAccess: true });
const catId = new Map(categories.docs.map((c) => [c.slug as string, c.id]));
if (!catId.has("eyes")) {
  log("create category: eyes (Eye care)");
  if (!DRY) {
    const c = await payload.create({ collection: "categories", data: { title: "Eye care", slug: "eyes" }, locale: "en", overrideAccess: true });
    await payload.update({ collection: "categories", id: c.id, data: { title: "Augenpflege" }, locale: "de", overrideAccess: true });
    await payload.update({ collection: "categories", id: c.id, data: { title: "Soins des yeux" }, locale: "fr", overrideAccess: true });
    catId.set("eyes", c.id);
  }
}

// ───────────── 2. brands ─────────────
const allBrandNames = new Set<string>([...demoBrands.map((b) => brandName(b.name)), ...demoProducts.map((p) => brandName(p.brand)), ...EXISTING_BRANDS]);
const existingBrands = await payload.find({ collection: "brands", limit: 500, depth: 0, overrideAccess: true });
const brandId = new Map(existingBrands.docs.map((b) => [b.slug as string, b.id]));
for (const name of [...allBrandNames].sort((a, b) => a.localeCompare(b))) {
  const slug = slugify(name);
  if (brandId.has(slug)) continue;
  log(`create brand: ${name}`);
  if (DRY) continue;
  const b = await payload.create({ collection: "brands", data: { name, slug, origin: ORIGIN.en }, locale: "en", overrideAccess: true });
  for (const l of ["de", "fr"] as const) await payload.update({ collection: "brands", id: b.id, data: { origin: ORIGIN[l] }, locale: l, overrideAccess: true });
  brandId.set(slug, b.id);
}
const brandRef = (name: string | undefined) => (name ? brandId.get(slugify(name)) : undefined);

// ───────────── 3. existing products: brand + match with the demo ─────────────
const ours = await payload.find({ collection: "products", limit: 500, depth: 0, locale: "en", overrideAccess: true, draft: false });
const seen = new Set<string>();
/** Demo entries with another product's photo and text (the "100 ml" COSRX entry is the right one). */
const BROKEN = new Set(["Advanced Snail 96 Mucin Power Essence 100ml"]);
const unique = demoProducts.filter((p) => {
  if (BROKEN.has(clean(p.name))) return false;
  const key = `${brandName(p.brand)}|${clean(p.name).toLowerCase()}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

/** Similar names that are different products (checked by hand against the dry run). */
const NOT_THE_SAME = new Set(["Fresh Moisture Scrub Wash", "Revive Under Eye Patch: Ginseng + Retinal"]);
/** Each existing product is matched once; a second demo entry for it is a duplicate and skipped. */
const taken = new Set<number>();
/** Same product under a slightly different name (demo name → the shop's title). */
const SAME_AS: Record<string, string> = { "345 Relief Cream (Renewal) – 50 ml": "Dr. Althea 345 Relief Cream" };
const matchFor = (p: DemoProduct) => {
  if (NOT_THE_SAME.has(clean(p.name))) return undefined;
  const same = SAME_AS[clean(p.name)];
  if (same) return ours.docs.find((o) => o.title === same);
  const brand = brandName(p.brand).toLowerCase();
  const dw = words(clean(p.name));
  let best: (typeof ours.docs)[number] | undefined;
  let bestScore = 0;
  for (const o of ours.docs) {
    const ob = (brandOfTitle(o.title) ?? "").toLowerCase();
    if (ob !== brand) continue;
    const ow = words(o.title.slice(ob.length));
    const common = [...dw].filter((w) => ow.has(w)).length;
    const score = common / Math.max(1, dw.size, ow.size);
    if (score > bestScore) [best, bestScore] = [o, score];
  }
  return bestScore >= 0.75 ? best : undefined;
};

const textFields = (p: DemoProduct, l: Locale) => ({
  tagline: clean(p[`short_description_${l}`]) || undefined,
  description: (p[`description_${l}`] ?? "").trim() || undefined,
  howToUse: (p[`application_${l}`] ?? "").replace(/\t/g, " ").trim() || undefined,
});

let created = 0;
let updated = 0;
const lowRes: string[] = [];
for (const o of ours.docs) {
  const b = brandRef(brandOfTitle(o.title));
  const isSet = (o.categories ?? []).some((c) => (typeof c === "object" ? c.id : c) === catId.get("sets"));
  if (isSet) log(`unpublish routine set: ${o.title}`);
  if (DRY) continue;
  await payload.update({
    collection: "products",
    id: o.id,
    data: { ...(b ? { brand: b } : {}), ...(isSet ? { _status: "draft" as const } : {}) },
    overrideAccess: true,

  });
}

for (const p of unique) {
  const name = clean(p.name);
  const brand = brandName(p.brand);
  const match = matchFor(p);
  const price = Math.round(p.price * 100);
  const slug = slugify(p.slug || name);
  if (match) {
    if (taken.has(match.id)) {
      log(`skip duplicate in demo: ${brand} ${name}`);
      continue;
    }
    taken.add(match.id);
    log(`update existing: ${match.title}  ←  ${brand} ${name} (CHF ${p.price})`);
    if (DRY) continue;
    const photos = [];
    for (const [i, url] of p.images.entries()) photos.push(await uploadPhoto(url, `${slug}-${i + 1}`, `${brand} ${name}`));
    if (photos.some((ph) => ph.width < 700)) lowRes.push(`${brand} ${name}`);
    const keep = (match.gallery ?? []).map((g) => ({ image: typeof g.image === "object" ? g.image.id : g.image }));
    await payload.update({
      collection: "products",
      id: match.id,
      data: {
        priceInCHFEnabled: true,
        priceInCHF: price,
        brand: brandRef(brand),
        // The client's photo first; the shop's own photo stays as the second view.
        gallery: [...photos.map((ph) => ({ image: ph.id })), ...keep.slice(0, 1)],
        ...textFields(p, "en"),
        ingredients: clean(p.ingredients) || undefined,
      },
      locale: "en",
      overrideAccess: true,
    });
    for (const l of ["de", "fr"] as const)
      await payload.update({ collection: "products", id: match.id, data: textFields(p, l), locale: l, overrideAccess: true });
    updated++;
    continue;
  }

  const exists = await payload.find({ collection: "products", where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true });
  if (exists.docs.length) continue;
  const cat = catId.get(categorySlug(p.category, name));
  log(`create: ${brand} | ${name} | CHF ${p.price} | stock ${p.stock ?? 0} | ${categorySlug(p.category, name)} | ${p.images.length} photo(s)`);
  if (DRY) continue;
  const photos = [];
  for (const [i, url] of p.images.entries()) photos.push(await uploadPhoto(url, `${slug}-${i + 1}`, `${brand} ${name}`));
  if (photos.some((ph) => ph.width < 700)) lowRes.push(`${brand} ${name}`);
  const doc = await payload.create({
    collection: "products",
    data: {
      title: name,
      slug,
      _status: "published",
      brand: brandRef(brand),
      categories: cat ? [cat] : [],
      size: clean(p.volume) || undefined,
      gallery: photos.map((ph) => ({ image: ph.id })),
      priceInCHFEnabled: true,
      priceInCHF: price,
      inventory: p.stock ?? 0,
      lowStockThreshold: p.min_stock ?? 5,
      ...textFields(p, "en"),
      ingredients: clean(p.ingredients) || undefined,
    },
    locale: "en",
    overrideAccess: true,
  });
  for (const l of ["de", "fr"] as const)
    await payload.update({ collection: "products", id: doc.id, data: { title: name, ...textFields(p, l) }, locale: l, overrideAccess: true });
  created++;
}

// ───────────── 4. homepage: no routine sets ─────────────
if (!DRY) await payload.updateGlobal({ slug: "home", data: { sets: [] }, overrideAccess: true });

// ───────────── 5. pages ─────────────
const PAGE_SLUG: Record<string, string> = {
  about: "about", guide: "guide", legal_impressum: "impressum", legal_agb: "agb", legal_datenschutz: "datenschutz", legal_versand: "versand",
};
const existingPages = await payload.find({ collection: "pages", limit: 100, depth: 0, overrideAccess: true });
const pageSlugs = new Set(existingPages.docs.map((p) => p.slug));
for (const page of demoPages) {
  const slug = PAGE_SLUG[page.key];
  if (!slug || pageSlugs.has(slug)) continue;
  type Sections = { title: string; body: string; visible?: boolean }[];
  const x = (page.extra ?? {}) as Record<string, string | undefined> & { guide_sections?: Sections; en_guide_sections?: Sections; fr_guide_sections?: Sections };
  const versions: Record<Locale, { title: string; intro?: string; html: string }> = {
    de: { title: page.title, intro: page.subtitle ?? undefined, html: page.content },
    fr: { title: x.fr_title || page.title, intro: x.fr_subtitle, html: x.fr_content || "" },
    en: { title: x.en_title || page.title, intro: x.en_subtitle, html: x.en_content || "" },
  };
  if (slug === "datenschutz") versions.de.title = "Datenschutzerklärung"; // typo in the demo
  if (slug === "guide") {
    for (const l of ["de", "fr", "en"] as const) {
      const sections = (l === "de" ? x.guide_sections : x[`${l}_guide_sections`]) ?? [];
      versions[l].html += sections.filter((s) => s.visible !== false).map((s) => `<h2>${s.title}</h2>${s.body}`).join("");
      const note = l === "de" ? x.medical_notice : x[`${l}_medical_notice`];
      if (note) versions[l].html += `<blockquote>${note}</blockquote>`;
    }
  }
  if (slug === "about") {
    for (const l of ["de", "fr", "en"] as const) {
      const msg = l === "de" ? x.brand_message : x[`${l}_brand_message`];
      const sig = l === "de" ? x.signature : x[`${l}_signature`];
      if (msg) versions[l].html += `<blockquote>${msg}</blockquote>`;
      if (sig) versions[l].html += `<p><em>${sig}</em></p>`;
    }
  }
  log(`create page: ${slug} (${versions.en.title})`);
  if (DRY) continue;
  const doc = await payload.create({
    collection: "pages",
    data: { title: versions.en.title, slug, intro: versions.en.intro, content: versions.en.html ? await htmlToRichText(versions.en.html) : undefined },
    locale: "en",
    overrideAccess: true,
  });
  for (const l of ["de", "fr"] as const) {
    if (!versions[l].html) continue;
    await payload.update({
      collection: "pages",
      id: doc.id,
      data: { title: versions[l].title, intro: versions[l].intro, content: await htmlToRichText(versions[l].html) },
      locale: l,
      overrideAccess: true,
    });
  }
}

// ───────────── 6. FAQ ─────────────
const TOPIC: Record<string, "payment" | "shipping" | "returns" | "products" | "skin"> = {
  Bezahlung: "payment", Versand: "shipping", "Rückgabe": "returns", Produkte: "products", "Hautverträglichkeit": "skin",
};
const faqCount = (await payload.count({ collection: "faqs", overrideAccess: true })).totalDocs;
if (faqCount === 0) {
  for (const f of demoFaq) {
    log(`create FAQ: ${f.question_en}`);
    if (DRY) continue;
    const doc = await payload.create({
      collection: "faqs",
      data: { question: f.question_en, answer: f.answer_en, topic: TOPIC[f.category] ?? "products", order: f.sort_order },
      locale: "en",
      overrideAccess: true,
    });
    await payload.update({ collection: "faqs", id: doc.id, data: { question: f.question, answer: f.answer }, locale: "de", overrideAccess: true });
    await payload.update({ collection: "faqs", id: doc.id, data: { question: f.question_fr, answer: f.answer_fr }, locale: "fr", overrideAccess: true });
  }
}

log(`${DRY ? "DRY RUN — nothing changed. " : ""}created ${created}, updated ${updated} products`);
if (lowRes.length) log(`photos under 700 px (ask the client for better ones):\n  - ${lowRes.join("\n  - ")}`);
process.exit(0);
