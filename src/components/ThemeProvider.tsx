"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Theme = "classic" | "crimson";
export const THEMES: readonly Theme[] = ["classic", "crimson"];
export const THEME_KEY = "gg_theme_v1";

type Ctx = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggle: () => void;
};

const ThemeCtx = createContext<Ctx | null>(null);

function isTheme(v: unknown): v is Theme {
  return v === "classic" || v === "crimson";
}

/** <html data-theme> ni yangilaymiz — CSS tokenlari shunga qarab almashadi. */
function apply(theme: Theme) {
  try {
    const el = document.documentElement;
    if (theme === "classic") delete el.dataset.theme;
    else el.dataset.theme = theme;
  } catch {
    /* server/eski brauzer */
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Default — klassik (to'q sariq). Saqlangan tanlov mount'dan keyin o'qiladi.
  // (Flash bo'lmasligi uchun crimson layout'dagi kichik inline-skript bilan
  // paint'dan oldin ham qo'yiladi.)
  const [theme, setThemeState] = useState<Theme>("classic");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (isTheme(saved)) {
        setThemeState(saved);
        apply(saved);
      }
    } catch {
      /* localStorage yo'q — default qoladi */
    }
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    apply(t);
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {
      /* saqlab bo'lmasa ham ishlayveradi */
    }
  }, []);

  const toggle = useCallback(
    () => setTheme(theme === "classic" ? "crimson" : "classic"),
    [theme, setTheme],
  );

  return <ThemeCtx.Provider value={{ theme, setTheme, toggle }}>{children}</ThemeCtx.Provider>;
}

export function useTheme(): Ctx {
  const c = useContext(ThemeCtx);
  if (!c) throw new Error("useTheme must be used within <ThemeProvider>");
  return c;
}

/** Hozirgi brand rangini CSS tokendan o'qiydi (Leaflet/Telegram MainButton kabi
 *  JS orqali rang beradigan joylar uchun). Token topilmasa — klassik to'q sariq. */
export function readBrandColor(): string {
  if (typeof window === "undefined") return "#ff6a1a";
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--color-brand").trim();
    return v || "#ff6a1a";
  } catch {
    return "#ff6a1a";
  }
}
