"use client";

import { useCart } from "@payloadcms/plugin-ecommerce/client/react";
import Image from "next/image";
import Link from "next/link";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { BagLine } from "@/lib/cart";
import { formatCHF } from "@/lib/currency";
import { productImages } from "@/lib/product";

import { MinusIcon, PlusIcon, TrashIcon } from "./Icons";

/** The products in the bag with − / + / remove buttons. Used in the bag drawer and at checkout. */
export function BagLines({ lines }: { lines: BagLine[] }) {
  const { t } = useI18n();
  const { incrementItem, decrementItem, removeItem, isLoading } = useCart();

  return (
    <ul className="bag-list" role="list">
      {lines.map(({ key, itemId, product, variant, quantity, stock, total, problem }) => {
        const remove = () => itemId && removeItem(itemId);
        if (!product) {
          return (
            <li className="bag-item" key={key}>
              <span className="bag-item__img" />
              <div className="bag-item__info">
                <p className="bag-item__name">{t.orders.unavailable}</p>
                <button type="button" className="text-link bag-item__remove" onClick={remove} disabled={isLoading}>
                  {fmt(t.bag.remove, { name: "" }).trim()}
                </button>
              </div>
            </li>
          );
        }
        const image = productImages(product)[0];
        const options = variant?.options
          ?.map((o) => (typeof o === "object" ? o.label : null))
          .filter(Boolean)
          .join(", ");
        return (
          <li className="bag-item" key={key}>
            <Link href={`/products/${product.slug}`} className="bag-item__img">
              {image && <Image src={image.url} alt="" fill sizes="80px" />}
            </Link>
            <div className="bag-item__info">
              <Link href={`/products/${product.slug}`} className="bag-item__name">
                {product.title}
              </Link>
              <p className="bag-item__meta">{variant ? options || variant.title : product.size}</p>
              <div className="bag-item__actions">
                <div className="qty" role="group" aria-label={fmt(t.bag.quantityOf, { name: product.title })}>
                  <button
                    type="button"
                    className="qty__btn"
                    onClick={() => itemId && (quantity > 1 ? decrementItem(itemId) : remove())}
                    disabled={isLoading}
                    aria-label={quantity > 1 ? t.bag.decrease : fmt(t.bag.remove, { name: product.title })}
                  >
                    {quantity > 1 ? <MinusIcon /> : <TrashIcon />}
                  </button>
                  <span className="qty__n" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    className="qty__btn"
                    onClick={() => itemId && incrementItem(itemId)}
                    disabled={isLoading || quantity >= stock}
                    aria-label={t.bag.increase}
                  >
                    <PlusIcon />
                  </button>
                </div>
                {quantity > 1 && (
                  <button
                    type="button"
                    className="qty__btn"
                    onClick={remove}
                    disabled={isLoading}
                    aria-label={fmt(t.bag.remove, { name: product.title })}
                  >
                    <TrashIcon />
                  </button>
                )}
              </div>
              {problem && (
                <p className="field__error" role="alert">
                  {stock <= 0 ? t.product.soldOut : fmt(t.product.stockLow, { n: stock })}
                </p>
              )}
            </div>
            <span className="price bag-item__price">{formatCHF(total)}</span>
          </li>
        );
      })}
    </ul>
  );
}
