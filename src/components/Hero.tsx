import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { plural } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { SECTION_KO } from "@/lib/korean";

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
 * Split hero: headline on the left, studio photo on the right. On phones the photo stacks under the text,
 * so it never sits on top of the words.
 */
export async function Hero({
  title,
  lede,
  facts,
}: {
  title?: string | null;
  lede?: string | null;
  /** Live shop numbers shown under the buttons. */
  facts?: { products: number; brands: number };
}) {
  const { locale, t } = await getI18n();
  return (
    <section className="hero hero--photo" aria-labelledby="hero-title">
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
          {facts && facts.products > 0 && (
            <ul className="hero__facts" role="list" aria-label={t.hero.facts.label}>
              <li>{plural(locale, facts.products, t.hero.facts.products)}</li>
              {facts.brands > 0 && <li>{plural(locale, facts.brands, t.hero.facts.brands)}</li>}
              <li>{t.promo.title}</li>
            </ul>
          )}
        </div>
        <div className="hero__photo">
          <Image
            src="/images/hero-flowers.jpg"
            alt={t.hero.imageAlt}
            fill
            priority
            quality={90}
            sizes="(min-width: 900px) 50vw, 100vw"
          />
        </div>
      </div>
    </section>
  );
}
