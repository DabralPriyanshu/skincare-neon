import { RichText } from "@payloadcms/richtext-lexical/react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getI18n } from "@/i18n/server";
import type { Locale } from "@/i18n/config";
import { getPayloadClient } from "@/lib/payload";
import { mediaInfo } from "@/lib/product";

/** About, K-Beauty Guide and the legal pages, edited under Site → Pages. */
type Props = { params: Promise<{ page: string }> };

async function getPage(slug: string, locale: Locale) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const payload = await getPayloadClient();
  const { docs } = await payload.find({ collection: "pages", where: { slug: { equals: slug } }, limit: 1, depth: 1, locale });
  return docs[0] ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, t } = await getI18n();
  const page = await getPage((await params).page, locale);
  return page ? { title: page.title, description: page.intro ?? undefined } : { title: t.site.pageNotFound };
}

export default async function TextPage({ params }: Props) {
  const { locale, t } = await getI18n();
  const page = await getPage((await params).page, locale);
  if (!page) notFound();
  const image = mediaInfo(page.image, page.title);

  return (
    <div className={`page page--narrow text-page${image ? " text-page--with-image" : ""}`}>
      <header className="page__head">
        <h1 className="page__title">{page.title}</h1>
        {page.intro && <p className="section__intro text-page__intro">{page.intro}</p>}
      </header>
      {image && (
        <div className="text-page__image">
          <Image src={image.url} alt={image.alt} fill sizes="(min-width: 900px) 360px, 100vw" />
        </div>
      )}
      {page.content && <RichText className="prose" data={page.content} />}
      {page.slug === "about" && (
        <p className="text-page__cta">
          <Link className="btn btn--primary" href="/shop">
            {t.hero.shop}
          </Link>
        </p>
      )}
    </div>
  );
}
