"use client";

import { LANGS, LANG_META } from "@/lib/i18n";
import { useLang } from "./LangProvider";

/** Uz / Ru / En tilini almashtiruvchi ixcham tugmalar guruhi. */
export default function LangSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Til / Язык / Language"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line bg-card/70 p-0.5 backdrop-blur ${className}`}
    >
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          title={LANG_META[l].label}
          className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
            lang === l ? "bg-brand text-white shadow-sm shadow-brand/30" : "text-muted hover:text-white"
          }`}
        >
          {LANG_META[l].short}
        </button>
      ))}
    </div>
  );
}
