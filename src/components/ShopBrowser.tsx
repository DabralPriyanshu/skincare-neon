"use client";

import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import { useI18n } from "@/i18n/client";
import { fmt, plural } from "@/i18n/format";
import { categoryKorean, SECTION_KO } from "@/lib/korean";
import type { Brand, Category, Product } from "@/payload-types";

import { Korean } from "./Korean";
import { ProductCard } from "./ProductCard";
import { SortSelect } from "./SortSelect";

type Props = {
  products: Product[];
  categories: Pick<Category, "id" | "title" | "slug">[];
  brands: Pick<Brand, "id" | "name" | "slug">[];
};

/** Lower case without accents, so "creme" finds "Crème". */
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const searchText = (p: Product) =>
  plain(
    [
      p.title,
      typeof p.brand === "object" ? p.brand?.name : "",
      p.tagline,
      p.size,
      p.description,
      p.ingredients,
      ...(p.categories ?? []).map((c) => (typeof c === "object" ? c.title : "")),
    ]
      .filter(Boolean)
      .join(" "),
  );

const SORTS: Record<string, (a: Product, b: Product) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  "price-asc": (a, b) => (a.priceInCHF ?? 0) - (b.priceInCHF ?? 0),
  "price-desc": (a, b) => (b.priceInCHF ?? 0) - (a.priceInCHF ?? 0),
};

/**
 * Search, categories and sorting all happen in the browser on the products already loaded, so results change with
 * every letter and nothing is requested from the server. The address bar follows along, so a search can be shared.
 */
export function ShopBrowser({ products, categories, brands }: Props) {
  const { locale, t } = useI18n();
  const params = useSearchParams();
  const urlQ = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const brandSlug = params.get("brand") ?? "";
  const badge = params.get("badge") ?? "";
  const sort = params.get("sort") ?? "featured";
  const wantsFocus = params.get("focus") === "search";

  const [q, setQ] = useState(urlQ);
  // The search last written to, or read from, the address bar.
  const [synced, setSynced] = useState(urlQ);
  const input = useRef<HTMLInputElement>(null);

  // The address changed from outside (a menu link, the back button): follow it.
  const [seenUrlQ, setSeenUrlQ] = useState(urlQ);
  if (urlQ !== seenUrlQ) {
    setSeenUrlQ(urlQ);
    if (urlQ !== synced) {
      setSynced(urlQ);
      setQ(urlQ);
    }
  }

  const setUrl = (changes: Record<string, string>) => {
    const sp = new URLSearchParams(window.location.search);
    sp.delete("focus");
    for (const [key, value] of Object.entries(changes)) {
      if (value) sp.set(key, value);
      else sp.delete(key);
    }
    window.history.replaceState(null, "", sp.size ? `/shop?${sp}` : "/shop");
  };

  // Update the address once typing pauses.
  useEffect(() => {
    if (q === synced) return;
    const timer = setTimeout(() => {
      setSynced(q);
      setUrl({ q: q.trim() ? q : "" });
    }, 350);
    return () => clearTimeout(timer);
  }, [q, synced]);

  useEffect(() => {
    if (wantsFocus) input.current?.focus();
  }, [wantsFocus]);

  const indexed = useMemo(() => products.map((product) => ({ product, text: searchText(product) })), [products]);
  const activeCategory = categories.find((c) => c.slug === category);
  const activeId = activeCategory?.id;
  const activeBrand = brands.find((b) => b.slug === brandSlug);
  const term = useDeferredValue(q);

  const results = useMemo(() => {
    const wanted = categories.find((c) => c.slug === category)?.id;
    const wantedBrand = brands.find((b) => b.slug === brandSlug)?.id;
    const badges = t.product.badges as Record<string, string>;
    const wantedBadge = badges[badge] ? badge : "";
    const words = plain(term).split(/\s+/).filter(Boolean);
    const found = indexed
      .filter(({ product, text }) => {
        const inCategory =
          !wanted || (product.categories ?? []).some((c) => (typeof c === "object" ? c.id : c) === wanted);
        const ofBrand = !wantedBrand || (typeof product.brand === "object" ? product.brand?.id : product.brand) === wantedBrand;
        const hasBadge = !wantedBadge || product.badge === wantedBadge;
        return inCategory && ofBrand && hasBadge && words.every((word) => text.includes(word));
      })
      .map(({ product }) => product);
    const compare = SORTS[sort];
    return compare ? [...found].sort(compare) : found;
  }, [indexed, term, categories, category, brands, brandSlug, badge, sort, t]);

  const clear = () => {
    setQ("");
    setSynced("");
    setUrl({ q: "", category: "", brand: "", badge: "" });
  };

  return (
    <div className="page">
      <header className="page__head">
        <Korean className="ko--section">{activeCategory ? categoryKorean(activeCategory.slug) : SECTION_KO.shop}</Korean>
        <h1 className="page__title">{[(t.product.badges as Record<string, string>)[badge], activeBrand?.name, activeCategory?.title].filter(Boolean).join(" · ") || t.shop.title}</h1>
        <p className="section__intro" aria-live="polite">
          {plural(locale, results.length, t.shop.count)}
          {term.trim() ? ` ${fmt(t.shop.matching, { q: term.trim() })}` : ""}
        </p>
      </header>

      <div className="shop-bar">
        <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
          <label className="sr-only" htmlFor="search">
            {t.shop.searchLabel}
          </label>
          <input
            ref={input}
            id="search"
            className="field__input"
            type="search"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.shop.placeholder}
          />
        </form>
        <div className="shop-bar__selects">
          <div className="sort">
            <label htmlFor="brand">{t.site.brandFilter}</label>
            <select
              id="brand"
              className="field__input field__select"
              value={activeBrand?.slug ?? ""}
              onChange={(e) => setUrl({ brand: e.target.value })}
            >
              <option value="">{t.site.allBrandsOption}</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug ?? ""}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <SortSelect value={sort} onChange={(value) => setUrl({ sort: value === "featured" ? "" : value })} />
        </div>
      </div>

      <div className="chips" role="group" aria-label={t.shop.categories}>
        <button type="button" className="chip" aria-pressed={!activeCategory} onClick={() => setUrl({ category: "" })}>
          {t.shop.all}
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className="chip"
            aria-pressed={activeId === c.id}
            onClick={() => setUrl({ category: c.slug ?? "" })}
          >
            {c.title}
          </button>
        ))}
      </div>

      {results.length ? (
        <ul className="grid" role="list">
          {results.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} priority={i < 4} sizes="(min-width: 1100px) 25vw, (min-width: 700px) 33vw, 50vw" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <p>{t.shop.empty}</p>
          <button type="button" className="btn btn--ghost" onClick={clear}>
            {t.shop.clear}
          </button>
        </div>
      )}
    </div>
  );
}
