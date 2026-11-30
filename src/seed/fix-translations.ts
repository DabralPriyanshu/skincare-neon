/**
 * One-off content fix for the live database (2026-11-30, client feedback):
 * - K-Beauty Guide: the routine sections were only in German; adds them in English and French.
 * - Shipping page (versand): had no English or French text; adds both.
 * - AGB: return period 14 days → 7 days, in every language.
 * - Two products whose French "how to use" was still in English.
 * - French AGB: a broken tag (<h4>Remboursement</h3>) put the rest of the page inside a heading; rebuilt from the fixed text.
 *
 *   DRY_RUN=1 npx payload run src/seed/fix-translations.ts   → prints the plan, changes nothing
 *   npx payload run src/seed/fix-translations.ts             → applies it (a backup is written first)
 *
 * Texts come from seed-data/zkb, so a fresh import gives the same result. Safe to run again.
 */
import config from "@payload-config";
import { convertHTMLToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { Window } from "happy-dom";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getPayload } from "payload";

const DRY = process.env.DRY_RUN === "1";
const payload = await getPayload({ config });
const log = (msg: string) => console.log(`[fix] ${msg}`);
const seed = async <T>(file: string) => JSON.parse(await readFile(path.resolve(process.cwd(), "seed-data/zkb", file), "utf8")) as T;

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
  return convertHTMLToLexical({ editorConfig, html, JSDOM });
};

type Sections = { title: string; body: string; visible?: boolean }[];
type DemoPage = { key: string; extra: Record<string, unknown> | null };
const pages = await seed<DemoPage[]>("pages.json");
const extra = (key: string) => (pages.find((p) => p.key === key)?.extra ?? {}) as Record<string, string | undefined> & Record<string, Sections | undefined>;

const findPage = async (slug: string, locale: "de" | "fr" | "en") =>
  (await payload.find({ collection: "pages", where: { slug: { equals: slug } }, limit: 1, depth: 0, locale, fallbackLocale: false as never, overrideAccess: true })).docs[0];

// ───────────── backup ─────────────
const backup: Record<string, unknown> = {};
for (const l of ["de", "fr", "en"] as const) {
  backup[`pages.${l}`] = (await payload.find({ collection: "pages", limit: 100, depth: 0, locale: l, fallbackLocale: false as never, overrideAccess: true })).docs;
}
if (!DRY) {
  const dir = path.resolve(process.cwd(), "backups");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `pages-before-fix-translations-${Date.now()}.json`);
  await writeFile(file, JSON.stringify(backup, null, 1));
  log(`backup written: ${file}`);
}

// ───────────── 1. guide in EN + FR ─────────────
const g = extra("guide");
for (const l of ["en", "fr"] as const) {
  const sections = (g[`${l}_guide_sections`] as Sections | undefined) ?? [];
  if (!sections.length) throw new Error(`No ${l} guide sections in seed-data/zkb/pages.json`);
  const html =
    (g[`${l}_content`] as string) +
    sections.filter((s) => s.visible !== false).map((s) => `<h2>${s.title}</h2>${s.body}`).join("") +
    (g[`${l}_medical_notice`] ? `<blockquote>${g[`${l}_medical_notice`]}</blockquote>` : "");
  const doc = await findPage("guide", l);
  log(`guide (${l}): ${sections.length} sections`);
  if (!DRY) await payload.update({ collection: "pages", id: doc.id, data: { content: await htmlToRichText(html) }, locale: l, overrideAccess: true });
}

// ───────────── 2. shipping page in EN + FR ─────────────
const v = extra("legal_versand");
for (const l of ["en", "fr"] as const) {
  const doc = await findPage("versand", l);
  log(`versand (${l}): "${v[`${l}_title`]}"`);
  if (!DRY)
    await payload.update({
      collection: "pages",
      id: doc.id,
      data: { title: v[`${l}_title`] as string, content: await htmlToRichText(v[`${l}_content`] as string) },
      locale: l,
      overrideAccess: true,
    });
}

// ───────────── 2b. French AGB rebuilt from the fixed seed text ─────────────
{
  const fr = extra("legal_agb").fr_content as string;
  if (/<h4>[^<]*<\/h3>/.test(fr)) throw new Error("seed-data/zkb/pages.json still has the broken French AGB heading");
  const doc = await findPage("agb", "fr");
  log("agb (fr): rebuilt from seed-data (heading fix)");
  if (!DRY) await payload.update({ collection: "pages", id: doc.id, data: { content: await htmlToRichText(fr) }, locale: "fr", overrideAccess: true });
}

// ───────────── 3. AGB: 14 → 7 days ─────────────
const SEVEN: [RegExp, string][] = [
  [/14-tägiges/g, "7-tägiges"],
  [/innerhalb von 14 Tagen/g, "innerhalb von 7 Tagen"],
  [/de 14 jours/g, "de 7 jours"],
  [/dans les 14 jours/g, "dans les 7 jours"],
  [/14-day/g, "7-day"],
  [/within 14 days/g, "within 7 days"],
];
let changes = 0;
const toSeven = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(toSeven);
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(node)) {
      if (k === "text" && typeof val === "string") {
        const next = SEVEN.reduce((t, [re, to]) => t.replace(re, to), val);
        if (next !== val) changes++;
        out[k] = next;
      } else out[k] = toSeven(val);
    }
    return out;
  }
  return node;
};
for (const slug of ["agb", "versand", "datenschutz", "impressum", "about", "guide"]) {
  for (const l of ["de", "fr", "en"] as const) {
    const doc = await findPage(slug, l);
    if (!doc?.content) continue;
    const before = changes;
    const content = toSeven(doc.content) as typeof doc.content;
    if (changes === before) continue;
    log(`${slug} (${l}): ${changes - before} text(s) changed to 7 days`);
    if (!DRY) await payload.update({ collection: "pages", id: doc.id, data: { content }, locale: l, overrideAccess: true });
  }
}

// ───────────── 4. products with English text in the French "how to use" ─────────────
const products = await seed<{ slug: string; application_fr: string }[]>("products.json");
for (const slug of ["idebenone-blackberry-intense-cream", "aromatica-rosemary-scalp-scrub"]) {
  const src = products.find((p) => p.slug === slug);
  const { docs } = await payload.find({ collection: "products", where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true });
  if (!src || !docs[0]) {
    log(`product not found, skipped: ${slug}`);
    continue;
  }
  log(`product ${slug} (fr): how to use`);
  if (!DRY) await payload.update({ collection: "products", id: docs[0].id, data: { howToUse: src.application_fr.trim() }, locale: "fr", overrideAccess: true });
}

log(DRY ? "DRY RUN — nothing changed." : "done");
process.exit(0);
