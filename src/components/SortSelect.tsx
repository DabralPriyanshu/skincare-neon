"use client";

import { useI18n } from "@/i18n/client";

const OPTIONS = ["featured", "newest", "price-asc", "price-desc"] as const;

export function SortSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useI18n();

  return (
    <div className="sort">
      <label htmlFor="sort">{t.shop.sortBy}</label>
      <select
        id="sort"
        className="field__input field__select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {OPTIONS.map((o) => (
          <option key={o} value={o}>
            {t.shop.sort[o]}
          </option>
        ))}
      </select>
    </div>
  );
}
