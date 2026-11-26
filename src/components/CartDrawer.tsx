"use client";

import { useCart } from "@payloadcms/plugin-ecommerce/client/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { useI18n } from "@/i18n/client";
import { bagCount, bagLines, bagTotal } from "@/lib/cart";
import { formatCHF } from "@/lib/currency";
import { useBagUI } from "@/providers/BagUI";

import { BagLines } from "./BagLines";
import { BagIcon, CloseIcon } from "./Icons";

export function CartDrawer() {
  const { t } = useI18n();
  const { open, setOpen } = useBagUI();
  const { cart } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  useEffect(() => setOpen(false), [pathname, setOpen]);

  const lines = bagLines(cart);
  const count = bagCount(lines);

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby="bag-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === e.currentTarget && setOpen(false)}
    >
      <div className="drawer__panel">
        <header className="drawer__head">
          <h2 id="bag-title" className="drawer__title">
            {t.bag.title} {count > 0 && <span className="drawer__count">({count})</span>}
          </h2>
          <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={t.bag.close}>
            <CloseIcon />
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="drawer__empty">
            <span className="drawer__empty-icon" aria-hidden="true">
              <BagIcon />
            </span>
            <p>{t.bag.empty}</p>
            <Link className="btn btn--primary" href="/shop">
              {t.bag.start}
            </Link>
          </div>
        ) : (
          <>
            <BagLines lines={lines} />
            <footer className="drawer__foot">
              <div className="drawer__total">
                <span>{t.bag.subtotal}</span>
                <span className="price">{formatCHF(bagTotal(lines))}</span>
              </div>
              <p className="drawer__note">{t.bag.note}</p>
              <Link className="btn btn--primary btn--block" href="/checkout" onClick={() => setOpen(false)}>
                {t.bag.checkout}
              </Link>
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}
