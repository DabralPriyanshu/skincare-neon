import type { Locale } from "@/i18n/config";
import type { Brand } from "@/payload-types";

import { getPayloadClient } from "./payload";

export type BrandWithCount = { brand: Brand; count: number };

/** Brands that have at least one published product, A–Z, with how many products each has. */
export async function brandsInShop(locale: Locale): Promise<BrandWithCount[]> {
  const payload = await getPayloadClient();
  const [products, brands] = await Promise.all([
    payload.find({
      collection: "products",
      where: { _status: { equals: "published" }, brand: { exists: true } },
      select: { brand: true },
      depth: 0,
      pagination: false,
      locale,
    }),
    payload.find({ collection: "brands", sort: "name", depth: 1, pagination: false, locale }),
  ]);
  const counts = new Map<number, number>();
  for (const p of products.docs) {
    const id = typeof p.brand === "object" ? p.brand?.id : p.brand;
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return brands.docs
    .filter((b) => counts.has(b.id))
    .map((brand) => ({ brand, count: counts.get(brand.id) ?? 0 }))
    .sort((a, b) => a.brand.name.localeCompare(b.brand.name, "de", { sensitivity: "base" }));
}

