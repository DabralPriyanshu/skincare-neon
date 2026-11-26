import type { Metadata } from "next";
import Link from "next/link";

import { Korean } from "@/components/Korean";
import { plural } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { brandsInShop } from "@/lib/brands";
import { SECTION_KO } from "@/lib/korean";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.site.brandsTitle, description: t.site.brandsIntro };
}

export default async function BrandsPage() {
  const { locale, t } = await getI18n();
  const brands = await brandsInShop(locale);

  // A–Z groups, like a shop's brand index.
  const groups = new Map<string, typeof brands>();
  for (const item of brands) {
    const letter = item.brand.name.normalize("NFD").charAt(0).toUpperCase();
    const key = /[A-Z]/.test(letter) ? letter : "#";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return (
    <div className="page">
      <header className="page__head">
        <Korean className="ko--section">{SECTION_KO.brands}</Korean>
        <h1 className="page__title">{t.site.brandsTitle}</h1>
        <p className="section__intro">{t.site.brandsIntro}</p>
      </header>

      <nav className="brand-index__letters" aria-label={t.site.brandsTitle}>
        {[...groups.keys()].map((letter) => (
          <a key={letter} href={`#brands-${letter}`}>
            {letter}
          </a>
        ))}
      </nav>

      {[...groups.entries()].map(([letter, items]) => (
        <section key={letter} className="brand-index__group" id={`brands-${letter}`} aria-labelledby={`brands-${letter}-title`}>
          <h2 className="brand-index__letter" id={`brands-${letter}-title`}>
            {letter}
          </h2>
          <ul className="brand-index__list" role="list">
            {items.map(({ brand, count }) => (
              <li key={brand.id}>
                <Link className="brand-card" href={`/shop?brand=${encodeURIComponent(brand.slug ?? "")}`}>
                  <span className="brand-card__initial" aria-hidden="true">
                    {brand.name.charAt(0)}
                  </span>
                  <span className="brand-card__text">
                    <span className="brand-card__name">{brand.name}</span>
                    <span className="brand-card__meta">
                      {[brand.origin, plural(locale, count, t.site.brandProducts)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
