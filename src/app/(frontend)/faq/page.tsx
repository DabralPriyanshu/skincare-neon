import type { Metadata } from "next";
import Link from "next/link";

import { getI18n } from "@/i18n/server";
import { getPayloadClient } from "@/lib/payload";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.site.faqTitle, description: t.site.faqIntro };
}

type Props = { searchParams: Promise<{ topic?: string }> };

export default async function FaqPage({ searchParams }: Props) {
  const { locale, t } = await getI18n();
  const { topic = "" } = await searchParams;
  const payload = await getPayloadClient();
  const { docs } = await payload.find({ collection: "faqs", sort: "order", pagination: false, depth: 0, locale });
  const topics = Object.entries(t.site.faqTopics).filter(([key]) => docs.some((f) => f.topic === key));
  const shown = topic ? docs.filter((f) => f.topic === topic) : docs;

  return (
    <div className="page page--narrow">
      <header className="page__head">
        <h1 className="page__title">{t.site.faqTitle}</h1>
        <p className="section__intro">{t.site.faqIntro}</p>
      </header>

      <nav className="chips" aria-label={t.site.faqTitle}>
        <Link className="chip" href="/faq" aria-current={!topic ? "page" : undefined}>
          {t.site.faqAll}
        </Link>
        {topics.map(([key, label]) => (
          <Link key={key} className="chip" href={`/faq?topic=${key}`} aria-current={topic === key ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>

      <div className="faq">
        {shown.map((f) => (
          <details key={f.id} className="faq__item">
            <summary>{f.question}</summary>
            <p>{f.answer}</p>
          </details>
        ))}
      </div>

      <p className="faq__more">
        <Link className="text-link" href="/contact">
          {t.site.contact} →
        </Link>
      </p>
    </div>
  );
}
