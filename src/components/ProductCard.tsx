"use client";

import Image from "next/image";
import Link from "next/link";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { categoryKorean, productCategory } from "@/lib/korean";
import { brandOf, isSquare, priceOf, productImages, stockOf } from "@/lib/product";
import type { Product } from "@/payload-types";

import { AddToBag } from "./AddToBag";
import { Korean } from "./Korean";
import { Price } from "./Price";
import { WishlistButton } from "./WishlistButton";

type Props = { product: Product; sizes?: string; priority?: boolean };

/** Keeps an empty row at full height (a plain space would collapse). */
const EMPTY = " ";

/**
 * The first photo shows by default; on hover (or keyboard focus) the second photo
 * crossfades in and the add button slides up, as on the reference store.
 */
export function ProductCard({ product, sizes = "(min-width: 1100px) 25vw, (min-width: 700px) 33vw, 72vw", priority }: Props) {
  const { t } = useI18n();
  const [main, hover] = productImages(product);
  const { price, compareAt, off } = priceOf(product);
  const stock = stockOf(product);
  const category = productCategory(product);
  const brand = brandOf(product.brand);
  const low = stock > 0 && stock <= (product.lowStockThreshold ?? 5);
  const badges = t.product.badges as Record<string, string>;
  const badge = product.badge && product.badge !== "none" ? badges[product.badge] : null;
  const href = `/products/${product.slug}`;

  return (
    <article className="pcard" data-soldout={stock <= 0}>
      <div className="pcard__art">
        <Link href={href} className="pcard__media" tabIndex={-1} aria-hidden="true">
          {main && (
            <Image src={main.url} alt="" fill sizes={sizes} priority={priority} className={`pcard__img${isSquare(main) ? "" : " pcard__img--fit"}`} />
          )}
          {hover && (
            <Image src={hover.url} alt="" fill sizes={sizes} className={`pcard__img pcard__img--hover${isSquare(hover) ? "" : " pcard__img--fit"}`} />
          )}
        </Link>
        <div className="pcard__tags">
          {off ? <span className="seal seal--sale">{fmt(t.product.off, { n: off })}</span> : null}
          {badge ? <span className="seal">{badge}</span> : null}
          {stock <= 0 ? <span className="seal seal--muted">{t.product.soldOut}</span> : null}
        </div>
        <WishlistButton productId={product.id} name={product.title} />
      </div>
      <div className="pcard__body">
        {/* Every row is always there (empty when the product has no value) so all cards line up. */}
        <p className="pcard__brand">{brand?.name ?? EMPTY}</p>
        <p className="pcard__cat">
          {category ? (
            <>
              {category.title}
              <Korean>{categoryKorean(category.slug)}</Korean>
            </>
          ) : (
            EMPTY
          )}
        </p>
        <h3 className="pcard__name" title={product.title}>
          <Link href={href} className="pcard__link">
            {product.title}
          </Link>
        </h3>
        <p className="pcard__meta">{[product.tagline, product.size].filter(Boolean).join(" · ") || EMPTY}</p>
        <div className="pcard__buy">
          <Price price={price} compareAt={compareAt} off={off} />
          {low && <span className="pcard__low">{fmt(t.product.stockLow, { n: stock })}</span>}
        </div>
        {/* Always visible, as on the reference design (no hover needed, works the same on phones). */}
        {product.enableVariants ? (
          <Link href={href} className="btn btn--primary btn--block pcard__cta">
            {t.product.chooseOptions}
          </Link>
        ) : (
          <AddToBag className="btn btn--primary btn--block pcard__cta" productId={product.id} name={product.title} stock={stock} />
        )}
      </div>
    </article>
  );
}
