/**
 * Writes the Italian ("it") content from seed-data/zkb/it.json into the database:
 * products (tagline, description, how to use), pages, FAQ, categories and the homepage.
 * Product names, ingredients (INCI) and brand names are the same in every language,
 * so Italian falls back to English for those.
 *
 *   DRY_RUN=1 npx payload run src/seed/import-italian.ts   → prints the plan, changes nothing
 *   npx payload run src/seed/import-italian.ts             → applies it
 *
 * Needs the migration that adds the "it" locale (20261130_043605_add_italian). Safe to run again:
 * it only writes the Italian locale and leaves German, French and English untouched.
 */
import config from "@payload-config";
import { convertHTMLToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { Window } from "happy-dom";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPayload } from "payload";

type ItalianSeed = {
  products: Record<string, { tagline: string; description: string; howToUse: string }>;
  pages: Record<string, { title: string; intro?: string; html: string }>;
  faqs: Record<string, { question: string; answer: string }>;
  categories: Record<string, string>;
  home: { hero: { title: string; lede: string }; routine: Record<string, { title: string; note: string }> };
};

const DRY = process.env.DRY_RUN === "1";
const locale = "it" as const;
const payload = await getPayload({ config });
const log = (msg: string) => console.log(`[it] ${msg}`);
const it = JSON.parse(await readFile(path.resolve(process.cwd(), "seed-data/zkb/it.json"), "utf8")) as ItalianSeed;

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

// ───────────── products ─────────────
const { docs: products } = await payload.find({ collection: "products", limit: 1000, depth: 0, locale: "en", overrideAccess: true });
let done = 0;
for (const p of products) {
  const t = p.slug ? it.products[p.slug] : undefined;
  if (!t) {
    log(`no Italian text, falls back to English: ${p.slug}`);
    continue;
  }
  if (!DRY) await payload.update({ collection: "products", id: p.id, data: { title: p.title, tagline: t.tagline, description: t.description, howToUse: t.howToUse }, locale, overrideAccess: true });
  done++;
}
log(`products: ${done}/${products.length}`);

// ───────────── pages ─────────────
for (const [slug, page] of Object.entries(it.pages)) {
  const { docs } = await payload.find({ collection: "pages", where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true });
  if (!docs[0]) {
    log(`page not found, skipped: ${slug}`);
    continue;
  }
  log(`page ${slug}: "${page.title}"`);
  if (!DRY)
    await payload.update({
      collection: "pages",
      id: docs[0].id,
      data: { title: page.title, intro: page.intro ?? null, content: await htmlToRichText(page.html) },
      locale,
      overrideAccess: true,
    });
}

// ───────────── FAQ ─────────────
for (const [id, f] of Object.entries(it.faqs)) {
  log(`FAQ ${id}: ${f.question}`);
  if (!DRY) await payload.update({ collection: "faqs", id: Number(id), data: { question: f.question, answer: f.answer }, locale, overrideAccess: true });
}

// ───────────── categories ─────────────
for (const [slug, title] of Object.entries(it.categories)) {
  const { docs } = await payload.find({ collection: "categories", where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true });
  if (!docs[0]) continue;
  if (!DRY) await payload.update({ collection: "categories", id: docs[0].id, data: { title }, locale, overrideAccess: true });
}
log(`categories: ${Object.keys(it.categories).length}`);

// ───────────── homepage ─────────────
// Arrays are saved whole per locale, so the Italian routine keeps every row's product and Hangul label.
const home = await payload.findGlobal({ slug: "home", depth: 0, locale: "en", overrideAccess: true });
const routine = (home.routine ?? []).map((r) => ({ ...r, ...(r.id ? it.home.routine[r.id] : undefined) }));
log(`homepage: hero + ${routine.length} routine steps`);
if (!DRY) await payload.updateGlobal({ slug: "home", data: { hero: it.home.hero, routine }, locale, overrideAccess: true });

log(DRY ? "DRY RUN — nothing changed." : "done");
process.exit(0);
