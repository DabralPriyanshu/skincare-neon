import type { Metadata } from "next";

import { ShopBrowser } from "@/components/ShopBrowser";
import { getI18n } from "@/i18n/server";
import { brandsInShop } from "@/lib/brands";
import { getPayloadClient } from "@/lib/payload";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.shop.title, description: t.shop.description };
}

export default async function ShopPage() {
  const { locale } = await getI18n();
  const payload = await getPayloadClient();
  const [categories, products, brands] = await Promise.all([
    payload.find({ collection: "categories", sort: "title", limit: 50, depth: 0, locale }),
    payload.find({
      collection: "products",
      where: { _status: { equals: "published" } },
      sort: "title",
      pagination: false,
      depth: 1,
      locale,
    }),
    brandsInShop(locale),
  ]);
  // Only categories that have products (an empty filter would lead nowhere).
  const used = new Set(products.docs.flatMap((p) => (p.categories ?? []).map((c) => (typeof c === "object" ? c.id : c))));
  return (
    <ShopBrowser
      products={products.docs}
      categories={categories.docs.filter((c) => used.has(c.id))}
      brands={brands.map(({ brand }) => brand)}
    />
  );
}
