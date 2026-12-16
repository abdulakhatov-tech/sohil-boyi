"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import SiteFooter from "@/components/SiteFooter";
import LangSwitcher from "@/components/LangSwitcher";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import { useT } from "@/components/LangProvider";
import { discountedPrice, som } from "@/lib/format";

export interface PopularItem { id: string; name: string; price: number; image: string | null; emoji: string; discountPercent: number }
export interface CatItem { id: string; name: string; emoji: string }
export interface PromoBanner { code: string; type: "percent" | "fixed"; value: number; minOrder: number }
export interface LandingShop {
  shopName: string;
  slogan: string;
  phone: string;
  address: string;
  workHours: string;
  isOpen: boolean;
  manualClosed: boolean;
  closedNote: string;
  instagram: string;
}

export default function LandingClient({
  shop,
  popular,
  categories,
  promos,
  botUsername,
  telHref,
}: {
  shop: LandingShop;
  popular: PopularItem[];
  categories: CatItem[];
  promos: PromoBanner[];
  botUsername: string | null;
  telHref: string;
}) {
  const t = useT();
  const [copied, setCopied] = useState("");
  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).then(
      () => { setCopied(code); setTimeout(() => setCopied(""), 1500); },
      () => {},
    );
  };
  const steps = [
    { n: "1", icon: "🍲", title: t("Tanlang"), text: t("Menyudan yoqtirgan taomlaringizni savatga qo'shing.") },
    { n: "2", icon: "📝", title: t("Ma'lumot qoldiring"), text: t("Ism, telefon va manzilingizni kiriting.") },
    { n: "3", icon: "🚗", title: t("Qabul qiling"), text: t("Biz tayyorlab, bepul yetkazib beramiz.") },
  ];

  return (
    <main className="themed flex min-h-dvh flex-col bg-ink text-fg">
      {/* Yuqori lenta — asosiy afzalliklar + til almashtirish */}
      <div className="border-b border-brand/30 bg-brand/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-2 text-center text-xs font-semibold text-gold sm:text-sm">
          <span>🚗 {t("Bepul yetkazib berish")}</span>
          <span className="hidden sm:inline text-line">•</span>
          <span>🕙 {shop.workHours}</span>
          <span className="hidden sm:inline text-line">•</span>
          <a href={telHref} className="text-fg hover:text-brand">📞 {shop.phone}</a>
          <div className="ml-auto flex items-center gap-2">
            <ThemeSwitcher />
            <LangSwitcher />
          </div>
        </div>
      </div>

      {/* Promo-kodlar lentasi — faqat "Saytda ko'rsatish" yoqilgan faol kodlar */}
      {promos.length > 0 && (
        <section className="border-b border-brand/20 bg-gradient-to-r from-brand/15 via-brand/5 to-transparent">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
            <span className="text-sm font-extrabold text-brand">🎟 {t("Promo-kodlar")}:</span>
            {promos.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => copyCode(p.code)}
                title={t("Nusxalash")}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-card px-3 py-1 text-sm transition hover:border-brand active:scale-95"
              >
                <b className="tracking-wide text-fg">{p.code}</b>
                <span className="font-bold text-brand">{p.type === "percent" ? `−${p.value}%` : `−${som(p.value)}`}</span>
                {p.minOrder > 0 && <span className="text-xs text-muted">({som(p.minOrder)}+)</span>}
                <span className="text-xs text-muted">{copied === p.code ? `✓ ${t("nusxalandi")}` : "📋"}</span>
              </button>
            ))}
            <span className="text-xs text-muted">— {t("buyurtma vaqtida kiriting")}</span>
          </div>
        </section>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="glow-brand-hero pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 md:grid-cols-2 md:py-20">
          <div className="text-center md:text-left">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                shop.isOpen ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${shop.isOpen ? "bg-green-400" : "bg-red-400"}`} />
              {shop.isOpen ? t("Hozir ochiq") : shop.manualClosed ? t("Vaqtincha yopiq") : t("Hozir yopiq")}
              {!shop.manualClosed && <> · {shop.workHours}</>}
            </span>
            {!shop.isOpen && shop.manualClosed && shop.closedNote && (
              <p className="mt-2 text-sm font-medium text-red-300">{shop.closedNote}</p>
            )}

            <h1 className="mt-5 font-display text-5xl font-bold leading-[1.05] md:text-7xl">{shop.shopName}</h1>
            <p className="mt-3 text-lg font-semibold text-gold md:text-xl">{shop.slogan}</p>
            <p className="mx-auto mt-4 max-w-md text-sm text-muted md:mx-0 md:text-base">
              {t("Milliy taomlar: osh, mastava, manti, shashlik va boshqalar. Onlayn buyurtma bering — yetkazib berish bepul.")}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <Link
                href="/app"
                className="flex items-center justify-center gap-2 rounded-2xl bg-brand px-8 py-4 text-base font-bold text-white shadow-lg shadow-brand/30 transition hover:bg-brand-dark active:scale-95"
              >
                🍲 {t("Menyu va buyurtma")}
              </Link>
              {botUsername && (
                <a
                  href={`https://t.me/${botUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold text-white transition active:scale-95"
                  style={{ backgroundColor: "#2AABEE" }}
                >
                  ✈️ Telegram
                </a>
              )}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 rounded-full bg-brand/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-8 -left-6 h-40 w-40 rounded-full bg-gold/10 blur-3xl" />
            <div className="card-elev relative overflow-hidden rounded-3xl border border-line bg-card p-8 text-center">
              <div className="placeholder-food pointer-events-none absolute inset-x-0 top-0 h-28 opacity-70" />
              <Image src="/logo-sm.png" width={128} height={128} alt={shop.shopName} priority className="relative mx-auto h-28 w-28 rounded-2xl ring-4 ring-brand/30 md:h-32 md:w-32" />
              <div className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-brand/15 px-4 py-1.5 text-sm font-bold text-brand">
                🚗 {t("Bepul yetkazib berish")}
              </div>
              <p className="relative mt-4 text-sm text-muted">{t("Issiq va yangi taomlar — eshigingizgacha.")}</p>
              <div className="relative mt-4 flex items-center justify-center gap-3 text-3xl">
                <span>🍚</span><span>🍢</span><span>🥟</span><span>🍲</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategoriyalar */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-2 pt-4">
        <h2 className="mb-4 text-2xl font-extrabold md:text-3xl">{t("Kategoriyalar")}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-6">
          {categories.map((c) => (
            <Link
              key={c.id}
              href="/app"
              className="group flex flex-col items-center gap-2 rounded-2xl border border-line bg-card p-5 text-center transition duration-200 hover:-translate-y-1 hover:border-brand/40 hover:bg-card-2"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-3xl transition group-hover:bg-brand/20">{c.emoji}</span>
              <span className="text-sm font-bold leading-tight">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Mashhur taomlar */}
      {popular.length > 0 && (
        <section className="mx-auto w-full max-w-6xl px-6 pb-2 pt-8">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold md:text-3xl">🔥 {t("Mashhur taomlar")}</h2>
            <Link href="/app" className="shrink-0 text-sm font-semibold text-brand hover:text-brand-dark">{t("Barchasi →")}</Link>
          </div>
          <div className="no-scrollbar -mx-6 flex snap-x gap-4 overflow-x-auto px-6 pb-2">
            {popular.map((p) => (
              <Link
                key={p.id}
                href="/app"
                className="card-elev group flex w-40 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-card transition duration-200 hover:-translate-y-1 hover:border-brand/40 sm:w-48"
              >
                <div className="relative aspect-square overflow-hidden">
                  {p.image ? (
                    <Image src={p.image} alt={p.name} fill sizes="(max-width: 640px) 160px, 192px" className="object-cover transition-transform duration-300 group-hover:scale-[1.06]" />
                  ) : (
                    <div className="placeholder-food flex aspect-square w-full items-center justify-center">
                      <span className="select-none text-5xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)]">{p.emoji}</span>
                    </div>
                  )}
                  <span className="card-img-scrim pointer-events-none absolute inset-0" />
                  {p.discountPercent > 0 && (
                    <span className="absolute right-2 top-2 rounded-full bg-coral px-2 py-0.5 text-[11px] font-extrabold text-ink shadow-md shadow-coral/40">−{p.discountPercent}%</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-2.5">
                  <h3 className="line-clamp-2 text-sm font-bold leading-tight">{p.name}</h3>
                  {p.discountPercent > 0 ? (
                    <span className="mt-auto flex flex-col pt-2 leading-tight">
                      <span className="text-[11px] text-muted line-through">{som(p.price)}</span>
                      <span className="text-[15px] font-extrabold text-price">{som(discountedPrice(p.price, p.discountPercent))}</span>
                    </span>
                  ) : (
                    <span className="mt-auto pt-2 text-[15px] font-extrabold text-price">{som(p.price)}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Qanday ishlaydi */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-4 pt-10">
        <h2 className="mb-5 text-2xl font-extrabold md:text-3xl">{t("Qanday ishlaydi?")}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="flex items-center gap-4 rounded-2xl border border-line bg-card p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-extrabold text-ink">{s.n}</span>
              <div>
                <h3 className="text-base font-bold">{s.icon} {s.title}</h3>
                <p className="mt-0.5 text-sm text-muted">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Aloqa + chaqiruv */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-16 pt-8 md:pb-24">
        <div className="overflow-hidden rounded-3xl border border-line bg-card">
          <div className="grid gap-px bg-line sm:grid-cols-3">
            <div className="bg-card p-6">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">{t("Ish vaqti")}</div>
              <div className="mt-1 font-bold">🕙 {shop.workHours}</div>
            </div>
            <a href={telHref} className="bg-card p-6 transition hover:bg-card-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">{t("Telefon")}</div>
              <div className="mt-1 font-bold text-brand">📞 {shop.phone}</div>
            </a>
            <div className="bg-card p-6">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">{t("Manzil")}</div>
              <div className="mt-1 font-bold">📍 {shop.address}</div>
            </div>
          </div>
          <div className="flex flex-col items-center gap-4 border-t border-line p-6 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <div className="text-lg font-extrabold">{t("Hoziroq buyurtma bering")}</div>
              <div className="text-sm text-muted">🚗 {t("Yetkazib berish mutlaqo bepul")}</div>
            </div>
            <Link
              href="/app"
              className="w-full rounded-2xl bg-brand px-8 py-4 text-center text-base font-bold text-white shadow-lg shadow-brand/30 transition hover:bg-brand-dark active:scale-95 sm:w-auto"
            >
              🍲 {t("Menyuni ochish")}
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter shopName={shop.shopName} phone={shop.phone} botUsername={botUsername} instagram={shop.instagram} className="mt-auto" />
    </main>
  );
}
