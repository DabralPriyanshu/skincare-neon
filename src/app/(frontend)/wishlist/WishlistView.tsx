"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { HeartIcon } from "@/components/Icons";
import { Korean } from "@/components/Korean";
import { ProductCard } from "@/components/ProductCard";
import { useI18n } from "@/i18n/client";
import { plural } from "@/i18n/format";
import type { Product } from "@/payload-types";
import { useWishlist } from "@/providers/Wishlist";

/** Liked products, read from this browser. Unliking one here removes its card straight away. */
export function WishlistView() {
  const { locale, t } = useI18n();
  const w = t.wishlist;
  const { ids, ready } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  // Ids already asked for, so unliking a product never triggers another request.
  const [requested, setRequested] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);
  const needKey = ready ? ids.filter((id) => !requested.includes(id)).join(",") : "";

  useEffect(() => {
    if (!needKey) return;
    let cancelled = false;
    const params = new URLSearchParams({ depth: "1", limit: "200", locale, "where[id][in]": needKey });
    fetch(`/api/products?${params}`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { docs: Product[] }) => {
        if (cancelled) return;
        setProducts((prev) => [...prev, ...data.docs.filter((d) => !prev.some((p) => p.id === d.id))]);
        setRequested((prev) => [...prev, ...needKey.split(",").map(Number)]);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [needKey, locale]);

  const loading = !ready || (Boolean(needKey) && !failed);
  // Keep the order the shopper liked them in (newest first), and drop any they just unliked.
  // Unpublished or deleted products don't come back from the API and so aren't shown.
  const shown = products.filter((p) => ids.includes(p.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

  return (
    <div className="page">
      <header className="page__head page__head--center">
        <Korean className="ko--section">찜한 제품</Korean>
        <h1 className="page__title">{w.title}</h1>
        {!loading && shown.length > 0 && <p className="section__intro">{plural(locale, shown.length, w.count)}</p>}
      </header>

      {loading ? (
        <p className="muted" aria-busy="true">
          {w.loading}
        </p>
      ) : failed ? (
        <p className="form-error" role="alert">
          {t.common.generic}
        </p>
      ) : shown.length === 0 ? (
        <div className="wish-empty">
          <span className="wish-empty__icon" aria-hidden="true">
            <HeartIcon />
          </span>
          <h2 className="wish-empty__title">{w.emptyTitle}</h2>
          <p className="muted">{w.emptyText}</p>
          <Link className="btn btn--primary" href="/shop">
            {w.browse}
          </Link>
        </div>
      ) : (
        <>
          <ul className="grid" role="list">
            {shown.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} sizes="(min-width: 1100px) 25vw, (min-width: 700px) 33vw, 50vw" />
              </li>
            ))}
          </ul>
          <p className="muted wish-note">{w.note}</p>
        </>
      )}
    </div>
  );
}
