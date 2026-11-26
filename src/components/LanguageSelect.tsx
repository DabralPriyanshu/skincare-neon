"use client";

import { useTransition } from "react";

import { setLocale } from "@/i18n/actions";
import { useI18n } from "@/i18n/client";
import { LOCALE_NAMES, LOCALES } from "@/i18n/config";

/** Desktop header: one small button per language ("DE FR EN"), the current one filled. */
export function LanguageSwitch() {
  const { locale, t } = useI18n();
  const [pending, startTransition] = useTransition();

  return (
    <div className="langswitch" role="group" aria-label={t.lang.label} data-pending={pending}>
      <svg className="langswitch__icon" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
        <path
          d="M4 5h9M8.5 3v2M6 5c.6 3 2.6 5.6 5.5 7M11 5c-.8 3.6-3.4 6.6-7 8.2M13 21l4-10 4 10M14.4 17.5h5.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          className="langswitch__btn"
          lang={l}
          title={LOCALE_NAMES[l]}
          aria-pressed={l === locale}
          disabled={pending}
          onClick={() => l !== locale && startTransition(() => setLocale(l))}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/**
 * A native select (so it works with keyboard, screen readers and phone pickers) laid invisibly
 * over a small "DE ▾" pill. The open list shows each language in its own name.
 */
export function LanguageSelect() {
  const { locale, t } = useI18n();
  const [pending, startTransition] = useTransition();

  return (
    <label className="lang" data-pending={pending}>
      <span className="sr-only">{t.lang.label}</span>
      <span className="lang__code" aria-hidden="true">
        {locale.toUpperCase()}
      </span>
      <svg className="lang__chev" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
        <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <select
        className="lang__select"
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          startTransition(() => setLocale(next));
        }}
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>
            {LOCALE_NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
