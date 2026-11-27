import Link from "next/link";
import type { CSSProperties } from "react";

import { getI18n } from "@/i18n/server";
import { SECTION_KO } from "@/lib/korean";

import { HeroFilm } from "./HeroFilm";
import { Korean } from "./Korean";

// x, y, size, drift sideways, duration, delay
const BUBBLES = [
  ["6%", "18%", "34px", "14px", "9s", "0s"],
  ["38%", "12%", "64px", "-20px", "13s", "-4s"],
  ["52%", "30%", "22px", "10px", "8s", "-2s"],
  ["70%", "8%", "92px", "-16px", "15s", "-7s"],
  ["88%", "26%", "40px", "18px", "11s", "-3s"],
  ["24%", "78%", "52px", "-12px", "12s", "-6s"],
  ["4%", "62%", "18px", "8px", "7s", "-1s"],
];

/**
 * Full-width skincare film behind a soft cream veil, with the headline centred on top.
 * The video is muted and looping, so browsers autoplay it; a small button pauses it.
 * Video: Mixkit "A young woman applies skincare moisturizing cream on her face" (#50426), Mixkit Stock Video Free License.
 */
export async function Hero({ title, lede }: { title?: string | null; lede?: string | null }) {
  const { t } = await getI18n();
  return (
    <section className="hero hero--film" aria-labelledby="hero-title">
      <HeroFilm />
      <div className="hero__veil" aria-hidden="true" />
      <div className="hero__bubbles" aria-hidden="true">
        {BUBBLES.map(([x, y, s, dx, d, delay]) => (
          <span key={x + y} style={{ "--x": x, "--y": y, "--s": s, "--dx": dx, "--d": d, "--delay": delay } as CSSProperties} />
        ))}
      </div>
      <div className="hero__inner">
        <div className="hero__copy">
          <Korean className="ko--section">{SECTION_KO.hero}</Korean>
          <h1 id="hero-title" className="hero__title">
            {title || t.hero.title}
          </h1>
          <p className="hero__lede">{lede || t.hero.lede}</p>
          <div className="hero__actions">
            <Link className="btn btn--primary" href="/shop">
              {t.hero.shop}
            </Link>
            <Link className="btn btn--ghost" href="/guide">
              {t.site.guide}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
