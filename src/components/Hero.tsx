import Image from "next/image";
import Link from "next/link";

import { getI18n } from "@/i18n/server";

/**
 * Editorial hero: the headline and the two buttons centred on the pink, a wide rounded photo
 * 15 px beneath them, and the trust strip right under the photo.
 */
export async function Hero({ title }: { title?: string | null }) {
  const { t } = await getI18n();
  const heading = (title || t.hero.title).trim();
  // The headline's last word (the city, in the CMS title) gets the pink accent; very short titles stay plain.
  const words = heading.split(/\s+/);
  const accent = words.length > 2 ? words.pop() : undefined;

  return (
    <section className="hx" aria-labelledby="hero-title">
      <div className="hx__wrap">
        <h1 id="hero-title" className="hx__title">
          {words.join(" ")} {accent && <em className="hx__accent">{accent}</em>}
        </h1>
        <div className="hx__actions">
          <Link className="btn btn--primary" href="/shop">
            {t.hero.shop}
          </Link>
          <Link className="btn btn--ghost" href="/guide">
            {t.site.guide}
          </Link>
        </div>
        <div className="hx__media">
          <Image
            src="/images/hero-flowers.jpg"
            alt={t.hero.imageAlt}
            fill
            priority
            quality={90}
            sizes="(min-width: 1320px) 1180px, 100vw"
          />
        </div>
      </div>
    </section>
  );
}
