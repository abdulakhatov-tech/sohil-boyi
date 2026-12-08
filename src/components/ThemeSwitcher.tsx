"use client";

import { useTheme, type Theme } from "./ThemeProvider";

// Swatch ranglari ataylab literal (mavzuga bog'liq emas).
const SWATCH: Record<Theme, string> = {
  classic: "#ff6a1a",
  crimson: "#d02437",
};
const LABEL: Record<Theme, string> = {
  classic: "Klassik (to'q sariq)",
  crimson: "Qizil (crimson)",
};

/** Mavzu rangini almashtiruvchi ixcham tugma (klassik ↔ crimson).
 *  Ikki rangli nuqta joriy mavzuni ko'rsatadi; bosilса ikkinchisiga o'tadi. */
export default function ThemeSwitcher({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const next: Theme = theme === "classic" ? "crimson" : "classic";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Mavzu: ${LABEL[theme]} → ${LABEL[next]}`}
      title={`Mavzu: ${LABEL[theme]} → ${LABEL[next]}`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-card/70 p-2 backdrop-blur transition hover:border-brand/40 ${className}`}
    >
      {/* Joriy mavzu rangi — bosilganda o'zgaradi (vizual javob). */}
      <span
        className="block h-4 w-4 rounded-full ring-1 ring-black/20 transition-colors"
        style={{
          background: `conic-gradient(${SWATCH[theme]} 0 75%, ${SWATCH[next]} 75% 100%)`,
        }}
      />
    </button>
  );
}
