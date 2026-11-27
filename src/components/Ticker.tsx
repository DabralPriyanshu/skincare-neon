import type { CSSProperties } from "react";

import { getI18n } from "@/i18n/server";

/**
 * A thin strip above the header with the shop's promises drifting left to right (7-day returns, free shipping, …).
 * Repeated so the loop never shows a gap; paused while the pointer is over it.
 */
export async function Ticker() {
  const { t } = await getI18n();
  const items = t.ticker;
  // Enough repeats to cover wide screens even with only a couple of messages.
  const half = Array.from({ length: Math.max(2, Math.ceil(8 / items.length)) }, () => items).flat();
  return (
    <div className="ticker" role="region" aria-label={items[0]}>
      <ul className="ticker__track" role="list" style={{ "--ticker-s": `${half.length * 7}s` } as CSSProperties}>
        {[...half, ...half].map((text, i) => (
          <li key={i} aria-hidden={i >= items.length || undefined}>
            <span className="ticker__dot" aria-hidden="true">
              ✦
            </span>
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
