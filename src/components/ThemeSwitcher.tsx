"use client";

import { useTheme, type Theme } from "./ThemeProvider";

// Swatch ranglari ataylab literal (mavzuga bog'liq emas) — tanlovni ko'rsatadi.
const SWATCH: Record<Theme, string> = {
  classic: "#ff6a1a",
  crimson: "#d02437",
};
const LABEL: Record<Theme, string> = {
  classic: "Klassik (to'q sariq)",
  crimson: "Qizil (crimson)",
};

/** Mavzu rangini (klassik / crimson) almashtiruvchi ixcham tugmalar guruhi. */
export default function ThemeSwitcher({ className = "" }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  return (
    <div
      role="group"
      aria-label="Mavzu rangi"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line bg-card/70 p-0.5 backdrop-blur ${className}`}
    >
      {(["classic", "crimson"] as const).map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => setTheme(t)}
          aria-pressed={theme === t}
          title={LABEL[t]}
          aria-label={LABEL[t]}
          className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
            theme === t ? "ring-2 ring-white/80" : "opacity-70 hover:opacity-100"
          }`}
        >
          <span
            className="h-4 w-4 rounded-full ring-1 ring-black/20"
            style={{ backgroundColor: SWATCH[t] }}
          />
        </button>
      ))}
    </div>
  );
}
