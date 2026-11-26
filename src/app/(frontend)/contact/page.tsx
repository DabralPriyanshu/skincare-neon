import type { Metadata } from "next";
import Link from "next/link";

import { getI18n } from "@/i18n/server";
import { CONTACT_EMAIL } from "@/lib/brand";

import { ContactForm } from "./ContactForm";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.site.contactTitle, description: t.site.contactIntro };
}

export default async function ContactPage() {
  const { t } = await getI18n();
  return (
    <div className="page page--narrow page--auth">
      <header className="page__head">
        <h1 className="page__title">{t.site.contactTitle}</h1>
        <p className="section__intro">{t.site.contactIntro}</p>
      </header>
      <ContactForm />
      <p className="contact__direct">
        {t.site.contactDirect} <a className="text-link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
      <p>
        <Link className="text-link" href="/faq">
          {t.site.contactFaq} →
        </Link>
      </p>
    </div>
  );
}
