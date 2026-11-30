import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { INGREDIENTS, REVIEWS } from "@/data/sample-content";
import { fmt, plural } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { getI18n } from "@/i18n/server";
import { BRAND } from "@/lib/brand";
import { formatCHF } from "@/lib/currency";
import { categoryKorean, SECTION_KO } from "@/lib/korean";
import { priceOf, productImages, stockOf } from "@/lib/product";
import type { Brand, Product } from "@/payload-types";

import { AddToBag } from "./AddToBag";
import { HeartIcon, LeafIcon, PinIcon, ShieldIcon, StarIcon } from "./Icons";
import { Korean } from "./Korean";
import { NewsletterForm } from "./NewsletterForm";
import { Price } from "./Price";
// Carefully curated · 100% authentic · Shipped from Switzerland · Clean beauty
const TRUST_ICONS = [HeartIcon, ShieldIcon, PinIcon, LeafIcon];

export async function TrustStrip() {
  const { t } = await getI18n();
  return (
    <section className="trust" aria-label={t.trust.label}>
      <ul className="trust__list" role="list">
        {t.trust.items.map((label, i) => {
          const Icon = TRUST_ICONS[i % TRUST_ICONS.length];
          return (
            <li key={label}>
              <Icon />
              <span>{label}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export type CategoryTile = { slug: string; title: string; count: number; image?: { url: string; alt?: string | null } };

/** "Shop by category": one photo tile per category that has products, linking to its shop filter. */
export async function CategoryTiles({ tiles }: { tiles: CategoryTile[] }) {
  if (tiles.length < 3) return null;
  const { locale, t } = await getI18n();
  return (
    <section className="section cats" id="categories" aria-labelledby="cats-title">
      <div className="section__head">
        <div>
          <Korean className="ko--section">{SECTION_KO.categories}</Korean>
          <h2 id="cats-title" className="section__title">
            {t.home.categoriesTitle}
          </h2>
          <p className="section__intro">{t.home.categoriesIntro}</p>
        </div>
      </div>
      <ul className="cats__grid" role="list">
        {tiles.map((c) => (
          <li key={c.slug}>
            <Link className="cat" href={`/shop?category=${encodeURIComponent(c.slug)}`}>
              <span className="cat__art">
                {c.image && <Image src={c.image.url} alt="" fill sizes="(min-width: 1100px) 20vw, (min-width: 700px) 30vw, 45vw" className="cat__img" />}
              </span>
              <span className="cat__text">
                <Korean className="cat__ko">{categoryKorean(c.slug)}</Korean>
                <span className="cat__name">{c.title}</span>
                <span className="cat__count">{plural(locale, c.count, t.home.categoryCount)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Wide banner between sections, as on the reference design, with the shop's real offer (free shipping). */
export async function PromoBanner() {
  const { t } = await getI18n();
  const p = t.promo;
  return (
    <section className="section promo-wrap" aria-labelledby="promo-title">
      <div className="promo">
        <div className="promo__art">
          <Image src="/images/zkb/hero.webp" alt="" fill sizes="(min-width: 900px) 45vw, 100vw" className="promo__img" />
        </div>
        <div className="promo__text">
          <p className="promo__eyebrow">{p.eyebrow}</p>
          <h2 id="promo-title" className="promo__title">
            {p.title}
          </h2>
          <p className="promo__lede">{p.text}</p>
          <Link className="btn btn--light" href="/shop">
            {p.cta} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Homepage FAQ: the first questions from Site > FAQ in the admin, opening in place, with a link to all of them. */
export async function HomeFaq({ faqs }: { faqs: { id: number | string; question: string; answer: string }[] }) {
  if (!faqs.length) return null;
  const { t } = await getI18n();
  return (
    <section className="section home-faq" id="faq" aria-labelledby="home-faq-title">
      <div className="home-faq__grid">
        <div className="home-faq__head">
          <Korean className="ko--section">자주 묻는 질문</Korean>
          <h2 id="home-faq-title" className="section__title">
            {t.site.faqTitle}
          </h2>
          <p className="section__intro">{t.site.faqIntro}</p>
          <Link className="btn btn--ghost" href="/faq">
            {t.site.viewAll} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="faq home-faq__list">
          {faqs.map((f, i) => (
            <details key={f.id} className="faq__item" open={i === 0}>
              <summary>{f.question}</summary>
              <p>{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** "Our brands": every brand that has a product in the shop, linking to its filtered shop page. */
export async function BrandsStrip({ brands }: { brands: Pick<Brand, "id" | "name" | "slug">[] }) {
  if (!brands.length) return null;
  const { t } = await getI18n();
  return (
    <section className="section brands-strip" id="brands" aria-labelledby="brands-title">
      <div className="section__head section__head--center">
        <div>
          <Korean className="ko--section">{SECTION_KO.brands}</Korean>
          <h2 id="brands-title" className="section__title">
            {t.site.brandsTitle}
          </h2>
          <p className="section__intro">{t.site.brandsIntro}</p>
        </div>
      </div>
      <ul className="brands-strip__list" role="list">
        {brands.map((b) => (
          <li key={b.id}>
            <Link href={`/shop?brand=${encodeURIComponent(b.slug ?? "")}`}>{b.name}</Link>
          </li>
        ))}
      </ul>
      <p className="brands-strip__more">
        <Link className="btn btn--ghost" href="/brands">
          {t.site.allBrands}
        </Link>
      </p>
    </section>
  );
}

export type RoutineStep ={ title: string; korean?: string | null; note?: string | null; product?: Product | null };

export async function Routine({ steps }: { steps: RoutineStep[] }) {
  if (!steps.length) return null;
  const { t } = await getI18n();
  return (
    <section className="section routine" id="routine" aria-labelledby="routine-title">
      <div className="routine__intro">
        <Korean className="ko--section">{SECTION_KO.routine}</Korean>
        <h2 id="routine-title" className="section__title">
          {t.routine.title}
        </h2>
        <p className="section__intro">{t.routine.intro}</p>
      </div>
      <ol className="routine__list" role="list">
        {steps.map((step, i) => {
          const p = step.product;
          const img = p ? productImages(p)[0] : undefined;
          return (
            <li className="step" key={`${step.title}-${i}`}>
              <span className="step__n" aria-hidden="true">
                {i + 1}
              </span>
              <div className="step__text">
                <h3 className="step__title">
                  <span className="sr-only">{fmt(t.routine.step, { n: i + 1 })} </span>
                  {step.title}
                  {step.korean && (
                    <span className="step__ko" lang="ko">
                      {step.korean}
                    </span>
                  )}
                </h3>
                {step.note && <p>{step.note}</p>}
              </div>
              {p && (
                <div className="step__product">
                  <Link href={`/products/${p.slug}`} className="step__art">
                    {img && <Image src={img.url} alt="" fill sizes="52px" />}
                  </Link>
                  <div>
                    <Link href={`/products/${p.slug}`} className="step__pname">
                      {p.title}
                    </Link>
                    <p className="step__pmeta">
                      {p.size ? `${p.size} · ` : ""}
                      <span className="price">{formatCHF(priceOf(p).price)}</span>
                    </p>
                  </div>
                  <AddToBag
                    className="btn btn--ghost step__add"
                    productId={p.id}
                    name={p.title}
                    stock={stockOf(p)}
                    label={t.routine.add}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export async function Sets({ sets }: { sets: Product[] }) {
  if (!sets.length) return null;
  const { t } = await getI18n();
  return (
    <section className="section" id="sets" aria-labelledby="sets-title">
      <div className="section__head">
        <div>
          <Korean className="ko--section">{SECTION_KO.sets}</Korean>
          <h2 id="sets-title" className="section__title">
            {t.sets.title}
          </h2>
          <p className="section__intro">{t.sets.intro}</p>
        </div>
      </div>
      <div className="sets">
        {sets.map((set) => {
          const [img] = productImages(set);
          const { price, compareAt, off } = priceOf(set);
          return (
            <article className="set" key={set.id}>
              <Link href={`/products/${set.slug}`} className="set__art" tabIndex={-1} aria-hidden="true">
                {img && <Image src={img.url} alt="" fill sizes="(min-width: 800px) 25vw, 50vw" />}
              </Link>
              <div className="set__body">
                {off ? <span className="seal seal--inline seal--sale">{fmt(t.sets.save, { n: off })}</span> : null}
                <h3 className="set__name">
                  <Link href={`/products/${set.slug}`}>{set.title}</Link>
                </h3>
                {set.tagline && <p className="set__note">{set.tagline}</p>}
                <div className="pcard__buy">
                  <Price price={price} compareAt={compareAt} />
                  <AddToBag productId={set.id} name={set.title} stock={stockOf(set)} label={t.sets.add} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export async function Ingredients() {
  const { t } = await getI18n();
  return (
    <div className="photo-band">
      <Image src="/images/herb-oil.png" alt="" fill sizes="100vw" className="photo-band__img" />
      <div className="photo-band__veil" aria-hidden="true" />
      <section className="section" id="ingredients" aria-labelledby="ing-title">
        <div className="section__head">
          <div>
            <Korean className="ko--section">{SECTION_KO.ingredients}</Korean>
            <h2 id="ing-title" className="section__title">
              {t.ingredients.title}
            </h2>
            <p className="section__intro">{t.ingredients.intro}</p>
          </div>
        </div>
        <ul className="labels" role="list">
          {INGREDIENTS.map((ing, i) => {
            const text = t.ingredients.items[i] ?? { name: ing.en, note: ing.note };
            return (
              <li className="label" key={ing.en}>
                <span className="label__ko" lang="ko" aria-hidden="true">
                  {ing.ko}
                </span>
                <h3 className="label__en">{text.name}</h3>
                <p>{text.note}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export async function Story() {
  const { t } = await getI18n();
  return (
    <section className="section story" id="about" aria-labelledby="story-title">
      <div className="story__img">
        <Image src="/images/zkb/skincare.webp" alt={t.story.imageAlt} fill sizes="(min-width: 900px) 540px, 100vw" />
      </div>
      <div className="story__text">
        <Korean className="ko--section">{SECTION_KO.story}</Korean>
        <h2 id="story-title" className="section__title">
          {t.story.title}
        </h2>
        <p>{t.story.p1}</p>
        <p>{t.story.p2}</p>
        <Link className="btn btn--primary" href="/about">
          {t.site.storyCta}
        </Link>
      </div>
    </section>
  );
}

function Stars({ n, label }: { n: number; label: string }) {
  return (
    <span className="stars" role="img" aria-label={fmt(label, { n })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon key={i} filled={i <= n} />
      ))}
    </span>
  );
}

export type ReviewItem = { name: string; rating: number; quote: string; detail?: string | null };

function ReviewCard({ review, t }: { review: ReviewItem; t: Messages }) {
  return (
    <figure className="rv">
      <Stars n={review.rating} label={t.reviews.stars} />
      <blockquote className="rv__quote">&ldquo;{review.quote}&rdquo;</blockquote>
      <figcaption className="rv__who">
        <span className="rv__avatar" aria-hidden="true">
          {review.name.trim().charAt(0)}
        </span>
        <span>
          <span className="rv__name">{review.name}</span>
          {review.detail && <span className="rv__detail">{review.detail}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

/** Sample reviews from the original template, shown only until the shop adds its own in the admin. */
function sampleReviews(t: Messages): ReviewItem[] {
  return REVIEWS.map((r, i) => {
    const text = t.reviews.items[i] ?? { quote: r.quote, skin: r.skin };
    return { name: r.name, rating: r.stars, quote: text.quote, detail: fmt(t.reviews.skin, { skin: text.skin }) };
  });
}

/**
 * Reviews drifting slowly left to right in an endless strip (paused on hover or keyboard focus, still for
 * people who prefer less motion). The list is repeated so the loop never shows a gap.
 */
export async function Reviews({ reviews }: { reviews: ReviewItem[] }) {
  const { t } = await getI18n();
  const items = reviews.length ? reviews : sampleReviews(t);
  if (!items.length) return null;
  // Enough copies to fill wide screens; the animation moves exactly one half of the track.
  const half = Array.from({ length: Math.max(2, Math.ceil(8 / items.length)) }, () => items).flat();
  return (
    <section className="section reviews-band" id="reviews" aria-labelledby="rev-title">
      <div className="section__head section__head--center">
        <div>
          <Korean className="ko--section">{SECTION_KO.reviews}</Korean>
          <h2 id="rev-title" className="section__title">
            {t.reviews.title}
          </h2>
        </div>
      </div>
      <div className="marquee" style={{ "--marquee-s": `${half.length * 9}s` } as CSSProperties}>
        <ul className="marquee__track" role="list">
          {[...half, ...half].map((r, i) => (
            // Screen readers hear each review once; the repeats are only there to keep the strip moving.
            <li key={i} aria-hidden={i >= items.length || undefined}>
              <ReviewCard review={r} t={t} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export async function Footer() {
  const { t } = await getI18n();
  const f = t.footer;
  const s = t.site;
  return (
    <footer className="footer" id="footer">
      <div className="footer__news">
        <h2 className="footer__title">{f.newsTitle}</h2>
        <NewsletterForm />
      </div>
      <div className="footer__cols">
        <div>
          <Image className="footer__logo" src="/images/zkb/logo-wordmark.png" alt="" width={287} height={124} />
          <p className="footer__brand">{BRAND}</p>
          <Korean>{SECTION_KO.hero}</Korean>
          <p className="footer__note">{f.note}</p>
        </div>
        <nav aria-label={f.shop}>
          <h3>{f.shop}</h3>
          <ul role="list">
            <li><Link href="/shop">{f.allProducts}</Link></li>
            <li><Link href="/shop?sort=newest">{s.newArrivals}</Link></li>
            <li><Link href="/shop?badge=bestseller">{s.bestsellers}</Link></li>
            <li><Link href="/brands">{s.brands}</Link></li>
            <li><Link href="/orders">{f.orders}</Link></li>
            <li><Link href="/account">{f.account}</Link></li>
          </ul>
        </nav>
        <nav aria-label={s.information}>
          <h3>{s.information}</h3>
          <ul role="list">
            <li><Link href="/about">{s.about}</Link></li>
            <li><Link href="/guide">{s.guide}</Link></li>
            <li><Link href="/faq">{s.faq}</Link></li>
            <li><Link href="/contact">{s.contact}</Link></li>
          </ul>
        </nav>
        <nav aria-label={s.legal}>
          <h3>{s.legal}</h3>
          <ul role="list">
            <li><Link href="/impressum">{s.imprint}</Link></li>
            <li><Link href="/agb">{s.terms}</Link></li>
            <li><Link href="/datenschutz">{s.privacy}</Link></li>
            <li><Link href="/versand">{s.shipping}</Link></li>
          </ul>
        </nav>
      </div>
      <p className="footer__legal">&copy; {BRAND}. {f.rights}</p>
    </footer>
  );
}
