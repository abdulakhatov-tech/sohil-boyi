// ---------- Ko'p tillilik (uz / ru / en) ----------
// Kalit sifatida o'zbekcha manba matn ishlatiladi: uz uchun kalitning o'zi qaytadi,
// ru/en esa quyidagi lug'atdan olinadi. Tarjima topilmasa — o'zbekchaga qaytamiz
// (hech qachon bo'sh chiqmaydi). `{x}` ko'rinishidagi o'rinbosarlar vars bilan almashtiriladi.

export const LANGS = ["uz", "ru", "en"] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_META: Record<Lang, { label: string; short: string }> = {
  uz: { label: "O'zbekcha", short: "O'z" },
  ru: { label: "Русский", short: "Ру" },
  en: { label: "English", short: "EN" },
};

type Entry = { ru: string; en: string };

// Tarjimalar lug'ati. Yangi matn qo'shsangiz — shu yerga uz→{ru,en} qo'shing.
const T: Record<string, Entry> = {
  // --- Umumiy / landing ---
  "Bepul yetkazib berish": { ru: "Бесплатная доставка", en: "Free delivery" },
  "Hozir ochiq": { ru: "Сейчас открыто", en: "Open now" },
  "Hozir yopiq": { ru: "Сейчас закрыто", en: "Closed now" },
  "Milliy taomlar: osh, mastava, manti, shashlik va boshqalar. Onlayn buyurtma bering — yetkazib berish bepul.":
    { ru: "Национальные блюда: плов, мастава, манты, шашлык и другое. Закажите онлайн — доставка бесплатно.", en: "National dishes: plov, mastava, manti, shashlik and more. Order online — delivery is free." },
  "Menyu va buyurtma": { ru: "Меню и заказ", en: "Menu & order" },
  "Issiq va yangi taomlar — eshigingizgacha.": { ru: "Горячие и свежие блюда — до вашей двери.", en: "Hot, fresh food — right to your door." },
  "Kategoriyalar": { ru: "Категории", en: "Categories" },
  "Mashhur taomlar": { ru: "Популярные блюда", en: "Popular dishes" },
  "Barchasi →": { ru: "Все →", en: "All →" },
  "Qanday ishlaydi?": { ru: "Как это работает?", en: "How it works?" },
  "Tanlang": { ru: "Выберите", en: "Choose" },
  "Menyudan yoqtirgan taomlaringizni savatga qo'shing.": { ru: "Добавьте понравившиеся блюда из меню в корзину.", en: "Add dishes you like from the menu to the cart." },
  "Ma'lumot qoldiring": { ru: "Оставьте данные", en: "Leave your details" },
  "Ism, telefon va manzilingizni kiriting.": { ru: "Укажите имя, телефон и адрес.", en: "Enter your name, phone and address." },
  "Qabul qiling": { ru: "Получите", en: "Receive it" },
  "Biz tayyorlab, bepul yetkazib beramiz.": { ru: "Мы приготовим и доставим бесплатно.", en: "We cook and deliver it free." },
  "Ish vaqti": { ru: "Время работы", en: "Hours" },
  "Telefon": { ru: "Телефон", en: "Phone" },
  "Manzil": { ru: "Адрес", en: "Address" },
  "Hoziroq buyurtma bering": { ru: "Закажите прямо сейчас", en: "Order right now" },
  "Yetkazib berish mutlaqo bepul": { ru: "Доставка абсолютно бесплатная", en: "Delivery is absolutely free" },
  "Menyuni ochish": { ru: "Открыть меню", en: "Open the menu" },

  // --- Footer ---
  "Xodimlar kirishi →": { ru: "Вход для сотрудников →", en: "Staff login →" },
};

/** Berilgan tilga tarjima qiladi; `{x}` o'rinbosarlarni `vars` bilan almashtiradi. */
export function tr(lang: Lang, uz: string, vars?: Record<string, string | number>): string {
  let out = lang === "uz" ? uz : T[uz]?.[lang] ?? uz;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  }
  return out;
}
