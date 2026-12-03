"use client";

import { Children, useCallback, useEffect, useRef, type ReactNode } from "react";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";

import { ArrowLeftIcon, ArrowRightIcon } from "./Icons";

/** Copies of the review list in the row: the shopper starts in the middle one and is moved back to it unseen. */
const COPIES = 3;

/**
 * Reviews in an endless row that stays still until the shopper moves it: arrow buttons on wider screens,
 * swiping on phones (the arrows are hidden there), and arrow keys when the row has focus. There is no end:
 * past the last review the first one follows, in both directions.
 */
export function ReviewSlider({ title, head, children }: { title: string; head: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Width of one full copy of the list (cards plus the gaps between them). */
  const copyWidth = useCallback(() => {
    const el = trackRef.current;
    const first = el?.children[0] as HTMLElement | undefined;
    const nextCopy = el?.children[items.length] as HTMLElement | undefined;
    return first && nextCopy ? nextCopy.offsetLeft - first.offsetLeft : 0;
  }, [items.length]);

  // Start in the middle copy, and stay there when the layout changes.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const centre = () => {
      el.scrollLeft = copyWidth();
    };
    centre();
    const ro = new ResizeObserver(centre);
    ro.observe(el);
    return () => ro.disconnect();
  }, [copyWidth]);

  // Once scrolling stops, jump back into the middle copy if the shopper has drifted into an outer one.
  // The copies are identical, so the jump can't be seen.
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = trackRef.current;
      const w = copyWidth();
      if (!el || !w) return;
      if (el.scrollLeft < w * 0.5) el.scrollLeft += w;
      else if (el.scrollLeft > w * 1.5) el.scrollLeft -= w;
    }, 140);
  };

  // One card per click: the scroll snaps to the next card's start.
  const step = (dir: 1 | -1) => {
    const el = trackRef.current;
    const card = el?.children[0] as HTMLElement | undefined;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <>
      <div className="section__head section__head--center">{head}</div>
      <div className="rvslider">
        {/* Arrows sit beside the first and last visible review. Right moves every card one place to the
            right (the first review takes the second spot), left moves them one place to the left. */}
        <button type="button" className="icon-btn icon-btn--ring rvslider__arrow rvslider__arrow--left" onClick={() => step(1)} aria-label={fmt(t.carousel.next, { title })}>
          <ArrowLeftIcon />
        </button>
        <button type="button" className="icon-btn icon-btn--ring rvslider__arrow rvslider__arrow--right" onClick={() => step(-1)} aria-label={fmt(t.carousel.previous, { title })}>
          <ArrowRightIcon />
        </button>
      <div
        className="track track--reviews"
        ref={trackRef}
        onScroll={onScroll}
        tabIndex={0}
        role="region"
        aria-label={fmt(t.carousel.region, { title })}
        onKeyDown={(e) => {
          // Same direction as the on-screen arrows.
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            step(1);
          }
          if (e.key === "ArrowRight") {
            e.preventDefault();
            step(-1);
          }
        }}
      >
        {Array.from({ length: COPIES }, (_, copy) =>
          items.map((child, i) => (
            // Screen readers hear each review once: only the middle copy is announced.
            <div className="track__item" key={`${copy}-${i}`} aria-hidden={copy !== 1 || undefined}>
              {child}
            </div>
          )),
        )}
      </div>
      </div>
    </>
  );
}
