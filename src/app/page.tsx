import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import { connectDB } from "@/lib/db";
import { Category, getSettings, Product } from "@/lib/models";
import { productImage } from "@/lib/img";
import { discountedPrice, som } from "@/lib/format";

// Sahifa 60 soniyada bir qayta quriladi (ISR) — tez ochiladi, lekin do'kon holati/menyu
// o'zgarishi eng ko'pi 60s ichida aks etadi. Darhol kerak bo'lsa bu qiymatni kamaytiring.
export const revalidate = 60;

interface PopularItem { id: string; name: string; price: number; image: string | null; emoji: string; discountPercent: number }
interface CatItem { id: string; name: string; emoji: string }

async function loadPopular(): Promise<PopularItem[]> {
  try {
    await connectDB();
    const [cats, products] = await Promise.all([
      Category.find({ active: true }).lean(),
      Product.find({ available: true }).sort({ sort: 1, createdAt: 1 }).lean(),
    ]);
    const emojiByCat = new Map(cats.map((c) => [String(c._id), c.emoji]));
    const items = products.map((p) => ({
      id: String(p._id),
      name: p.name,
      price: Math.min(...p.sizes.map((s) => s.price)),
      image: productImage({ imageUrl: p.imageUrl, imageId: p.imageId ? String(p.imageId) : null }, 400),
      emoji: emojiByCat.get(String(p.categoryId)) ?? "🍲",
      discountPercent: p.discountPercent ?? 0,
    }));
    // Rasmli mahsulotlar oldinga — ko'rinishi chiroyliroq bo'ladi; eng ko'pi 8 ta
    items.sort((a, b) => (a.image ? 0 : 1) - (b.image ? 0 : 1));
    return items.slice(0, 8);
  } catch {
    return [];
  }
}

// Menyu hali bo'sh bo'lsa ham landing to'liq ko'rinishi uchun zahira kategoriyalar
const FALLBACK_CATEGORIES: CatItem[] = [
  { id: "osh", name: "Osh", emoji: "🍚" },
  { id: "milliy", name: "Milliy taomlar", emoji: "🍲" },
  { id: "manti", name: "Manti va somsa", emoji: "🥟" },
  { id: "shashlik", name: "Shashlik", emoji: "🍢" },
  { id: "nonushta", name: "Nonushta", emoji: "🍳" },
  { id: "ichim", name: "Ichimliklar", emoji: "🥤" },
];

async function loadCategories(): Promise<CatItem[]> {
  try {
    await connectDB();
    const cats = await Category.find({ active: true }).sort({ sort: 1, createdAt: 1 }).lean();
    const list = cats.map((c) => ({ id: String(c._id), name: c.name, emoji: c.emoji ?? "🍲" }));
    if (list.length) return list;
  } catch { /* bazaga ulanmasa — zahira ro'yxat */ }
  return FALLBACK_CATEGORIES;
}

const DEFAULTS = {
  shopName: "Sohil bo'yi",
  slogan: "Mazali taomlar — yaxshi kayfiyat garovi",
  phone: "+998 95 747 05 60",
  address: "Zafarobod",
  workHours: "10:00 – 23:00",
  isOpen: true,
  instagram: "",
};

async function loadShop() {
  try {
    await connectDB();
    const s = await getSettings();
    return {
      shopName: s.shopName ?? DEFAULTS.shopName,
      slogan: s.slogan ?? DEFAULTS.slogan,
      phone: s.phone ?? DEFAULTS.phone,
      address: s.address ?? DEFAULTS.address,
      workHours: s.workHours ?? DEFAULTS.workHours,
      isOpen: s.isOpen ?? DEFAULTS.isOpen,
      instagram: s.instagram ?? DEFAULTS.instagram,
      botUsername: s.botUsername ?? "",
    };
  } catch {
    return { ...DEFAULTS, botUsername: "" };
  }
}

const STEPS = [
  { n: "1", icon: "🍲", title: "Tanlang", text: "Menyudan yoqtirgan taomlaringizni savatga qo'shing." },
  { n: "2", icon: "📝", title: "Ma'lumot qoldiring", text: "Ism, telefon va manzilingizni kiriting." },
  { n: "3", icon: "🚗", title: "Qabul qiling", text: "Biz tayyorlab, bepul yetkazib beramiz." },
];

export default async function Home() {
  const [shop, popular, categories] = await Promise.all([loadShop(), loadPopular(), loadCategories()]);
  const botUsername = (shop.botUsername || process.env.BOT_USERNAME || "").replace(/^@/, "") || null;
  const telHref = `tel:${shop.phone.replace(/[^\d+]/g, "")}`;

  return (
    <main className="flex min-h-dvh flex-col bg-ink text-white">
      {/* Yuqori lenta — asosiy afzalliklar */}
      <div className="border-b border-brand/30 bg-brand/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-2 text-center text-xs font-semibold text-gold sm:text-sm">
          <span>🚗 Bepul yetkazib berish</span>
          <span className="hidden sm:inline text-line">•</span>
          <span>🕙 {shop.workHours}</span>
          <span className="hidden sm:inline text-line">•</span>
          <a href={telHref} className="text-white hover:text-brand">📞 {shop.phone}</a>
        </div>
      </div>

      {/* Hero — asimmetrik: chapda matn, o'ngda brend kartasi */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_15%_0%,rgba(255,106,26,0.22),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 md:grid-cols-2 md:py-20">
          {/* Chap: matn */}
          <div className="text-center md:text-left">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                shop.isOpen ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${shop.isOpen ? "bg-green-400" : "bg-red-400"}`} />
              {shop.isOpen ? "Hozir ochiq" : "Hozir yopiq"} · {shop.workHours}
            </span>

            <h1 className="mt-5 font-display text-5xl font-bold leading-[1.05] md:text-7xl">{shop.shopName}</h1>
            <p className="mt-3 text-lg font-semibold text-gold md:text-xl">{shop.slogan}</p>
            <p className="mx-auto mt-4 max-w-md text-sm text-muted md:mx-0 md:text-base">
              Milliy taomlar: osh, mastava, manti, shashlik va boshqalar. Onlayn buyurtma bering — yetkazib berish bepul.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <Link
                href="/app"
                className="flex items-center justify-center gap-2 rounded-2xl bg-brand px-8 py-4 text-base font-bold shadow-lg shadow-brand/30 transition hover:bg-brand-dark active:scale-95"
              >
                🍲 Menyu va buyurtma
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

          {/* O'ng: brend kartasi */}
          <div className="relative mx-auto w-full max-w-sm">
            <div className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 rounded-full bg-brand/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-8 -left-6 h-40 w-40 rounded-full bg-gold/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-3xl border border-line bg-card p-8 text-center shadow-xl shadow-black/40">
              <div className="placeholder-food pointer-events-none absolute inset-x-0 top-0 h-28 opacity-70" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-sm.png" width="256" height="256" alt={shop.shopName} fetchPriority="high" className="relative mx-auto h-28 w-28 rounded-2xl ring-4 ring-brand/30 md:h-32 md:w-32" />
              <div className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-brand/15 px-4 py-1.5 text-sm font-bold text-brand">
                🚗 Bepul yetkazib berish
              </div>
              <p className="relative mt-4 text-sm text-muted">Issiq va yangi taomlar — eshigingizgacha.</p>
              <div className="relative mt-4 flex items-center justify-center gap-3 text-3xl">
                <span>🍚</span><span>🍢</span><span>🥟</span><span>🍲</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategoriyalar — plitkalar */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-2 pt-4">
        <h2 className="mb-4 text-2xl font-extrabold md:text-3xl">Kategoriyalar</h2>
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

      {/* Mashhur taomlar — gorizontal tasma */}
      {popular.length > 0 && (
        <section className="mx-auto w-full max-w-6xl px-6 pb-2 pt-8">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold md:text-3xl">🔥 Mashhur taomlar</h2>
            <Link href="/app" className="shrink-0 text-sm font-semibold text-brand hover:text-brand-dark">Barchasi →</Link>
          </div>
          <div className="no-scrollbar -mx-6 flex snap-x gap-4 overflow-x-auto px-6 pb-2">
            {popular.map((p) => (
              <Link
                key={p.id}
                href="/app"
                className="group flex w-40 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl hover:shadow-black/40 sm:w-48"
              >
                <div className="relative overflow-hidden">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt={p.name} width={400} height={400} loading="lazy" decoding="async" className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.06]" />
                  ) : (
                    <div className="placeholder-food flex aspect-square w-full items-center justify-center">
                      <span className="select-none text-5xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)]">{p.emoji}</span>
                    </div>
                  )}
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-80" />
                  {p.discountPercent > 0 && (
                    <span className="absolute right-2 top-2 rounded-full bg-coral px-2 py-0.5 text-[11px] font-extrabold text-ink shadow-md shadow-coral/40">−{p.discountPercent}%</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-2.5">
                  <h3 className="line-clamp-2 text-sm font-bold leading-tight">{p.name}</h3>
                  {p.discountPercent > 0 ? (
                    <span className="mt-auto flex flex-col pt-2 leading-tight">
                      <span className="text-[11px] text-muted line-through">{som(p.price)}</span>
                      <span className="text-[15px] font-extrabold text-gold">{som(discountedPrice(p.price, p.discountPercent))}</span>
                    </span>
                  ) : (
                    <span className="mt-auto pt-2 text-[15px] font-extrabold text-gold">{som(p.price)}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Qanday ishlaydi — gorizontal qadamlar */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-4 pt-10">
        <h2 className="mb-5 text-2xl font-extrabold md:text-3xl">Qanday ishlaydi?</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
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
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Ish vaqti</div>
              <div className="mt-1 font-bold">🕙 {shop.workHours}</div>
            </div>
            <a href={telHref} className="bg-card p-6 transition hover:bg-card-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Telefon</div>
              <div className="mt-1 font-bold text-brand">📞 {shop.phone}</div>
            </a>
            <div className="bg-card p-6">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Manzil</div>
              <div className="mt-1 font-bold">📍 {shop.address}</div>
            </div>
          </div>
          <div className="flex flex-col items-center gap-4 border-t border-line p-6 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <div className="text-lg font-extrabold">Hoziroq buyurtma bering</div>
              <div className="text-sm text-muted">🚗 Yetkazib berish mutlaqo bepul</div>
            </div>
            <Link
              href="/app"
              className="w-full rounded-2xl bg-brand px-8 py-4 text-center text-base font-bold shadow-lg shadow-brand/30 transition hover:bg-brand-dark active:scale-95 sm:w-auto"
            >
              🍲 Menyuni ochish
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter shopName={shop.shopName} phone={shop.phone} botUsername={botUsername} instagram={shop.instagram} className="mt-auto" />
    </main>
  );
}
