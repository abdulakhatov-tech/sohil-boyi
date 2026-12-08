"use client";

import { useEffect, useRef, useState } from "react";
import { LANGS, LANG_META } from "@/lib/i18n";
import { useLang } from "./LangProvider";

/** Til tanlash — ixcham dropdown (mobilда joy tejaydi). */
export default function LangSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Tashqariga bosilganda yoki Escape'да yopamiz.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Til / Язык / Language"
        title={LANG_META[lang].label}
        className="inline-flex items-center gap-1 rounded-full border border-line bg-card/70 px-2.5 py-1.5 text-xs font-bold text-fg backdrop-blur transition hover:border-brand/40"
      >
        <span aria-hidden>🌐</span>
        <span>{LANG_META[lang].short}</span>
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          aria-hidden
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="animate-fade absolute right-0 top-full z-50 mt-1.5 min-w-[150px] overflow-hidden rounded-xl border border-line bg-card p-1 shadow-xl shadow-black/30"
        >
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              role="menuitemradio"
              aria-checked={lang === l}
              onClick={() => {
                setLang(l);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                lang === l ? "bg-brand text-white" : "text-fg hover:bg-card-2"
              }`}
            >
              <span>{LANG_META[l].label}</span>
              <span className={`text-[11px] font-bold ${lang === l ? "text-white/80" : "text-muted"}`}>
                {LANG_META[l].short}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
