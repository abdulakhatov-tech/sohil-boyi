"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Lang, LANGS, tr } from "@/lib/i18n";

const KEY = "gg_lang_v1";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (uz: string, vars?: Record<string, string | number>) => string;
};

const LangCtx = createContext<Ctx | null>(null);

function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  // Default — o'zbekcha. Saqlangan tanlov bo'lsa, mount'dan keyin o'qiymiz (gidratsiya mos bo'lsin).
  const [lang, setLangState] = useState<Lang>("uz");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (isLang(saved)) setLangState(saved);
    } catch {
      /* localStorage mavjud emas — default qoladi */
    }
  }, []);

  useEffect(() => {
    try {
      document.documentElement.lang = lang;
    } catch {
      /* server/old browser */
    }
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* saqlab bo'lmasa ham ishlayveradi */
    }
  }, []);

  const t = useCallback(
    (uz: string, vars?: Record<string, string | number>) => tr(lang, uz, vars),
    [lang],
  );

  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}

export function useLang(): Ctx {
  const c = useContext(LangCtx);
  if (!c) throw new Error("useLang must be used within <LangProvider>");
  return c;
}

/** Qisqa yo'l: faqat tarjima funksiyasi kerak bo'lganda. */
export function useT() {
  return useLang().t;
}
