import { connectDB } from "@/lib/db";
import { Category, getSettings, Product, PromoCode } from "@/lib/models";
import { productImage } from "@/lib/img";
import { hoursText, isOpenNow } from "@/lib/hours";
import LandingClient, { CatItem, PopularItem, PromoBanner } from "./LandingClient";

// Sahifa 60 soniyada bir qayta quriladi (ISR) — tez ochiladi, lekin do'kon holati/menyu
// o'zgarishi eng ko'pi 60s ichida aks etadi. Darhol kerak bo'lsa bu qiymatni kamaytiring.
export const revalidate = 60;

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

// Asosiy sahifada ko'rsatiladigan faol promo-kodlar (owner "Saytda ko'rsatish" ni yoqqanlari,
// muddati o'tmagan, limiti tugamagan). Maxfiy (guruh) kodlar showOnSite=false bo'lib chiqmaydi.
async function loadPromos(): Promise<PromoBanner[]> {
  try {
    await connectDB();
    const now = new Date();
    const promos = await PromoCode.find({
      active: true,
      showOnSite: { $ne: false }, // maydon yo'q (eski kodlar) yoki true — faqat aniq false yashiradi
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .sort({ createdAt: -1 })
      .lean();
    return promos
      .filter((p) => !(p.maxUses > 0 && p.usedCount >= p.maxUses))
      .slice(0, 4)
      .map((p) => ({ code: p.code, type: p.type as "percent" | "fixed", value: p.value, minOrder: p.minOrder ?? 0 }));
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
  manualClosed: false,
  closedNote: "",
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
      workHours: hoursText(s) || DEFAULTS.workHours,
      isOpen: isOpenNow(s),
      manualClosed: !!s.manualClosed,
      closedNote: s.manualClosed ? (s.closedNote ?? "") : "",
      instagram: s.instagram ?? DEFAULTS.instagram,
      botUsername: s.botUsername ?? "",
    };
  } catch {
    return { ...DEFAULTS, botUsername: "" };
  }
}

export default async function Home() {
  const [shop, popular, categories, promos] = await Promise.all([loadShop(), loadPopular(), loadCategories(), loadPromos()]);
  const botUsername = (shop.botUsername || process.env.BOT_USERNAME || "").replace(/^@/, "") || null;
  const telHref = `tel:${shop.phone.replace(/[^\d+]/g, "")}`;
  const { botUsername: _omit, ...landingShop } = shop;
  void _omit;

  return (
    <LandingClient
      shop={landingShop}
      popular={popular}
      categories={categories}
      promos={promos}
      botUsername={botUsername}
      telHref={telHref}
    />
  );
}
