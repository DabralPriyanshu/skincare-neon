"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { percentOff } from "@/lib/currency";
import { variantDocs } from "@/lib/product";
import type { Product } from "@/payload-types";

import { AddToBag } from "./AddToBag";
import { CardIcon, ReturnIcon, TruckIcon } from "./Icons";
import { Price } from "./Price";
import { WishlistButton } from "./WishlistButton";

const PERK_ICONS = [TruckIcon, CardIcon, ReturnIcon];

export function ProductBuy({ product }: { product: Product }) {
  const { t } = useI18n();
  const variants = product.enableVariants ? variantDocs(product) : [];
  const [variantId, setVariantId] = useState<number | undefined>(
    variants.find((v) => (v.inventory ?? 0) > 0)?.id ?? variants[0]?.id,
  );
  const variant = variants.find((v) => v.id === variantId);

  const mainButton = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // The bottom bar is placed in <body>, which only exists in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const el = mainButton.current;
    if (!el) return;
    // Show the bar only after the main button has scrolled up out of view, not before reaching it.
    const update = () => setShowBar(el.getBoundingClientRect().bottom < 0);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const price = variant?.priceInCHF ?? product.priceInCHF;
  const compareAt = product.compareAtPriceInCHF;
  const stock = variant ? (variant.inventory ?? 0) : (product.inventory ?? 0);
  const threshold = product.lowStockThreshold ?? 5;
  const labelFor = (v: (typeof variants)[number]) =>
    v.options
      ?.map((o) => (typeof o === "object" ? o.label : null))
      .filter(Boolean)
      .join(" / ") || v.title;

  return (
    <div className="buy">
      <Price className="buy__price" price={price} compareAt={compareAt} off={percentOff(price, compareAt)} />
      <p className="buy__tax">{t.product.vat}</p>

      {variants.length > 0 && (
        <fieldset className="variants">
          <legend>{t.product.size}</legend>
          <div className="variants__list">
            {variants.map((v) => (
              <label key={v.id} className="chip chip--option" data-disabled={(v.inventory ?? 0) <= 0}>
                <input
                  type="radio"
                  name="variant"
                  value={v.id}
                  checked={v.id === variantId}
                  onChange={() => setVariantId(v.id)}
                  disabled={(v.inventory ?? 0) <= 0}
                />
                {labelFor(v)}
                {(v.inventory ?? 0) <= 0 && <span className="sr-only"> {t.product.optionSoldOut}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <p className="stock" data-level={stock <= 0 ? "out" : stock <= threshold ? "low" : "in"} aria-live="polite">
        {stock <= 0 ? t.product.stockOut : stock <= threshold ? fmt(t.product.stockLow, { n: stock }) : t.product.stockIn}
      </p>

      <div ref={mainButton}>
        <AddToBag
          className="btn btn--primary btn--block btn--lg"
          productId={product.id}
          variantId={variant?.id}
          name={product.title}
          stock={stock}
          openBag
          disabled={variants.length > 0 && !variant}
        />
      </div>
      <WishlistButton className="heart-wide" productId={product.id} name={product.title} withLabel />

      <ul className="perks" role="list">
        {t.product.perks.map((perk, i) => {
          const Icon = PERK_ICONS[i % PERK_ICONS.length];
          return (
            <li key={perk}>
              <Icon />
              <span>{perk}</span>
            </li>
          );
        })}
      </ul>

      {/* Phones: once the main button scrolls away, the price and "Add to bag" stay at the bottom.
          Rendered into <body> so no animated parent can stop it sticking to the screen. */}
      {mounted &&
        createPortal(
          <div className="buybar" data-show={showBar} aria-hidden={!showBar}>
            <div className="buybar__info">
              <span className="buybar__name">{product.title}</span>
              <Price price={price} compareAt={compareAt} off={percentOff(price, compareAt)} />
            </div>
            <AddToBag
              className="btn btn--primary"
              productId={product.id}
              variantId={variant?.id}
              name={product.title}
              stock={stock}
              openBag
              disabled={!showBar || (variants.length > 0 && !variant)}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
