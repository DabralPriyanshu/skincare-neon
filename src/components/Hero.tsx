import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { plural } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { SECTION_KO } from "@/lib/korean";

import { Korean } from "./Korean";

// x, y, size, drift sideways, duration, delay. Kept below the header so they never sit behind the menu.
const BUBBLES = [
  ["5%", "34%", "34px", "14px", "9s", "0s"],
  ["44%", "30%", "56px", "-20px", "13s", "-4s"],
  ["50%", "62%", "22px", "10px", "8s", "-2s"],
  ["94%", "40%", "70px", "-16px", "15s", "-7s"],
  ["90%", "86%", "40px", "18px", "11s", "-3s"],
  ["30%", "88%", "48px", "-12px", "12s", "-6s"],
  ["3%", "74%", "18px", "8px", "7s", "-1s"],
];

const STICKER_TEXT = "K-BEAUTY ✦ ZÜRICH ✦ K-BEAUTY ✦ ZÜRICH ✦ ";

/** "134 products" → number and label apart, so the number can be set large. Works whatever side {n} is on. */
function Stat({ locale, n, forms }: { locale: Parameters<typeof plural>[0]; n: number; forms: { one: string; other: string } }) {
  const form = plural(locale, n, { one: "one", other: "other" }) === "one" ? forms.one : forms.other;
  const [before, after] = form.split("{n}");
  return (
    <li className="hero__stat">
      {before?.trim() && <span className="hero__stat-label">{before.trim()}</span>}
      <strong className="hero__stat-num">{n}</strong>
      {after?.trim() && <span className="hero__stat-label">{after.trim()}</span>}
    </li>
  );
}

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
  const heading = (title || t.hero.title).trim();
  // The headline's last word (the city, in the CMS title) gets the pink accent and underline; very short titles stay plain.
  const words = heading.split(/\s+/);
  const accent = words.length > 2 ? words.pop() : undefined;

  return (
    <section className="hero hero--photo" aria-labelledby="hero-title">
      <div className="hero__bubbles" aria-hidden="true">
        {BUBBLES.map(([x, y, s, dx, d, delay]) => (
          <span key={x + y} style={{ "--x": x, "--y": y, "--s": s, "--dx": dx, "--d": d, "--delay": delay } as CSSProperties} />
        ))}
      </div>
      <div className="hero__inner">
        <div className="hero__copy">
          <div className="hero__eyebrow">
            <Korean className="ko--section">{SECTION_KO.hero}</Korean>
            <span className="hero__tag">{t.promo.eyebrow}</span>
          </div>
          <h1 id="hero-title" className="hero__title">
            {accent ? (
              <>
                {words.join(" ")}{" "}
                <span className="hero__accent">
                  {accent}
                  <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 10.5C46 4 104 2.5 197 6.5" />
                  </svg>
                </span>
              </>
            ) : (
              heading
            )}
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
              <Stat locale={locale} n={facts.products} forms={t.hero.facts.products} />
              {facts.brands > 0 && <Stat locale={locale} n={facts.brands} forms={t.hero.facts.brands} />}
              <li className="hero__ship">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z" />
                  <circle cx="7" cy="17.5" r="1.8" />
                  <circle cx="17" cy="17.5" r="1.8" />
                </svg>
                {t.promo.title}
              </li>
            </ul>
          )}
        </div>
        <div className="hero__visual">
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
          <div className="hero__badge">
            <span className="hero__badge-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />
              </svg>
            </span>
            {t.ticker[0]}
          </div>
          <div className="hero__sticker" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <defs>
                <path id="hero-sticker-ring" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" />
              </defs>
              <text>
                <textPath href="#hero-sticker-ring" textLength="272">
                  {STICKER_TEXT}
                </textPath>
              </text>
            </svg>
            <span>한</span>
          </div>
        </div>
      </div>
    </section>
  );
}
