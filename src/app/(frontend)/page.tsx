import { Carousel } from "@/components/Carousel";
import { Hero } from "@/components/Hero";
import {
  CategoryTiles,
  Ingredients,
  PromoBanner,
  Reviews,
  Routine,
  HomeFaq,
  TrustStrip,
  type CategoryTile,
  type RoutineStep,
} from "@/components/Sections";
import { getI18n } from "@/i18n/server";
import { SECTION_KO } from "@/lib/korean";
import { getPayloadClient } from "@/lib/payload";
import { productImages } from "@/lib/product";
import type { Category, Product } from "@/payload-types";

// Stock and prices change from the admin at any time, so the homepage is rendered per request.
export const dynamic = "force-dynamic";

const isProduct = (p: unknown): p is Product =>
  typeof p === "object" && p !== null && (p as Product)._status === "published";

// Routine order: how a shopper would build their skincare, then the extras.
const CATEGORY_ORDER = ["cleansers", "toners", "serums", "moisturisers", "suncare", "treatments", "eyes", "lips", "body", "hair", "sets"];

/** One tile per category with products, pictured by its bestseller (or first product with a photo). */
function categoryTiles(categories: Category[], products: Product[]): CategoryTile[] {
  const rank = (slug: string) => (CATEGORY_ORDER.indexOf(slug) + 1 || 99);
  return categories
    .map((c) => {
      const inCat = products.filter((p) => (p.categories ?? []).some((pc) => (typeof pc === "object" ? pc.id : pc) === c.id));
      const pick = [...inCat].sort((a, b) => Number(b.badge === "bestseller") - Number(a.badge === "bestseller")).find((p) => productImages(p)[0]);
      const img = pick ? productImages(pick)[0] : undefined;
      return { slug: c.slug ?? "", title: c.title, count: inCat.length, image: img && { url: img.url, alt: img.alt } };
    })
    .filter((tile) => tile.count > 0 && tile.slug)
    .sort((a, b) => rank(a.slug) - rank(b.slug))
    .slice(0, 10);
}

export default async function HomePage() {
  const { locale, t } = await getI18n();
  const payload = await getPayloadClient();
  const home = await payload.findGlobal({ slug: "home", depth: 2, locale });

  let bestsellers = (home.bestsellers ?? []).filter(isProduct);
  if (!bestsellers.length) {
    const tagged = await payload.find({
      collection: "products",
      where: { badge: { equals: "bestseller" }, _status: { equals: "published" } },
      limit: 8,
      depth: 1,
      locale,
    });
    bestsellers = tagged.docs;
  }

  const [newest, categories, all, faqs] = await Promise.all([
    payload.find({
      collection: "products",
      where: { _status: { equals: "published" } },
      sort: "-createdAt",
      limit: 8,
      depth: 1,
      locale,
    }),
    payload.find({ collection: "categories", limit: 50, depth: 0, locale }),
    payload.find({
      collection: "products",
      where: { _status: { equals: "published" } },
      pagination: false,
      depth: 1,
      locale,
      select: { categories: true, gallery: true, badge: true, brand: true },
    }),
    payload.find({ collection: "faqs", sort: "order", limit: 6, depth: 0, locale }),
  ]);
  const tiles = categoryTiles(categories.docs, all.docs as Product[]);
  const brandIds = new Set(
    (all.docs as Product[]).map((p) => (typeof p.brand === "object" ? p.brand?.id : p.brand)).filter(Boolean),
  );
  const facts = { products: all.docs.length, brands: brandIds.size };

  const steps: RoutineStep[] = (home.routine ?? []).map((s) => ({
    title: s.title,
    korean: s.korean,
    note: s.note,
    product: isProduct(s.product) ? s.product : null,
  }));

  return (
    <>
      <Hero title={home.hero?.title} lede={home.hero?.lede} facts={facts} />
      <TrustStrip />
      <Carousel
        id="bestsellers"
        korean={SECTION_KO.bestsellers}
        title={t.home.bestsellers}
        intro={t.home.bestsellersIntro}
        products={bestsellers}
        more={{ href: "/shop?badge=bestseller", label: t.site.viewAll }}
      />
      <CategoryTiles tiles={tiles} />
      <PromoBanner />
      <Reviews
        reviews={(home.reviews ?? []).map((r) => ({ name: r.name, rating: r.rating, quote: r.quote, detail: r.detail }))}
      />
      <Routine steps={steps} />
      <Ingredients />
      <Carousel id="new" korean={SECTION_KO.newest} title={t.home.newest} products={newest.docs} more={{ href: "/shop?sort=newest", label: t.site.viewAll }} />
      <HomeFaq faqs={faqs.docs.map((f) => ({ id: f.id, question: f.question, answer: f.answer }))} />
    </>
  );
}
