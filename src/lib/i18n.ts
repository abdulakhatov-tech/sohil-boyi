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
  "Vaqtincha yopiq": { ru: "Временно закрыто", en: "Temporarily closed" },
  "Hozircha vaqtincha yopiqmiz — tez orada qaytamiz! Menyuni ko'rib turishingiz mumkin.": { ru: "Мы временно закрыты — скоро вернёмся! Меню можно посмотреть.", en: "We're temporarily closed — back soon! You can still browse the menu." },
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

  // --- Menyu / hero (app) ---
  "Ochiq": { ru: "Открыто", en: "Open" },
  "Yopiq": { ru: "Закрыто", en: "Closed" },
  "Bosh sahifa": { ru: "Главная", en: "Home" },
  "Issiq va tez yetkazib beramiz": { ru: "Горячее и быстрая доставка", en: "Hot food, fast delivery" },
  "Mazza qiladigan taomlar": { ru: "Вкусные блюда", en: "Delicious food" },
  "bir bosishda.": { ru: "в один клик.", en: "in one tap." },
  "Eng sara masalliqlar, issiqqina yetib keladi.": { ru: "Лучшие продукты — приходят горячими.", en: "Top ingredients — arrive hot." },
  "Chegirmalar": { ru: "Скидки", en: "Discounts" },
  "Chegirma": { ru: "Скидка", en: "Discount" },
  "{n} ta": { ru: "{n} шт", en: "{n}" },
  "Bepul": { ru: "Бесплатно", en: "Free" },
  "bepul": { ru: "бесплатно", en: "free" },
  "yetkazish": { ru: "доставка", en: "delivery" },
  "Taom qidirish...": { ru: "Поиск блюда...", en: "Search dishes..." },
  "Qidiruvni tozalash": { ru: "Очистить поиск", en: "Clear search" },
  "Narx": { ru: "Цена", en: "Price" },
  "Hammasi": { ru: "Все", en: "All" },
  "Hamma narx": { ru: "Любая цена", en: "Any price" },
  "{x} gacha": { ru: "до {x}", en: "up to {x}" },
  "{x} dan": { ru: "от {x}", en: "from {x}" },
  "{n} ta taom topildi": { ru: "Найдено блюд: {n}", en: "{n} dishes found" },
  "Tozalash": { ru: "Сбросить", en: "Clear" },
  "Hozir yopiqmiz. Ish vaqti: {h}. Menyuni ko'rishingiz mumkin.": { ru: "Сейчас закрыто. Время работы: {h}. Меню можно посмотреть.", en: "We're closed now. Hours: {h}. You can still browse the menu." },
  "Menyu tez orada qo'shiladi": { ru: "Меню скоро появится", en: "Menu coming soon" },
  "Bu filtrlar bo'yicha taom topilmadi": { ru: "По этим фильтрам ничего не найдено", en: "No dishes match these filters" },
  "Filtrlarni tozalash": { ru: "Сбросить фильтры", en: "Clear filters" },

  // --- Savat / checkout ---
  "Savat": { ru: "Корзина", en: "Cart" },
  "Savatingiz bo'sh": { ru: "Корзина пуста", en: "Your cart is empty" },
  "Menyuga o'tish": { ru: "Перейти в меню", en: "Go to menu" },
  "Izoh (ixtiyoriy): piyozsiz, achchiqroq...": { ru: "Комментарий (необяз.): без лука, поострее...", en: "Note (optional): no onion, spicier..." },
  "Yana qo'shish": { ru: "Добавить ещё", en: "Add more" },
  "Minimal buyurtma: {x}": { ru: "Мин. заказ: {x}", en: "Min. order: {x}" },
  "Rasmiylashtirish": { ru: "Оформить", en: "Checkout" },
  "Buyurtmani rasmiylashtirish": { ru: "Оформление заказа", en: "Checkout" },
  "Ismingiz": { ru: "Ваше имя", en: "Your name" },
  "Ism": { ru: "Имя", en: "Name" },
  "Telefon raqam": { ru: "Номер телефона", en: "Phone number" },
  "Telegram raqamini ulashish": { ru: "Поделиться номером Telegram", en: "Share Telegram number" },
  "Qanday olasiz?": { ru: "Как получите?", en: "How will you get it?" },
  "Yetkazib berish": { ru: "Доставка", en: "Delivery" },
  "Olib ketaman": { ru: "Заберу сам", en: "I'll pick up" },
  "Yetkazish nuqtasi (xaritada)": { ru: "Точка доставки (на карте)", en: "Delivery point (on the map)" },
  "Yetkazish manzilini xaritada belgilang (o'zingiz yoki uydagilar uchun). Zona: {km} km — to'q sariq doira ichida.":
    { ru: "Отметьте адрес доставки на карте (для себя или родных). Зона: {km} км — внутри оранжевого круга.", en: "Mark the delivery point on the map (for you or your family). Zone: {km} km — inside the orange circle." },
  "Manzil yetkazish zonasi ichida.": { ru: "Адрес внутри зоны доставки.", en: "Address is inside the delivery zone." },
  "Afsus, bu joyda xizmatimiz mavjud emas — zonadan tashqarida ({km} km).": { ru: "Увы, здесь доставка недоступна — вне зоны ({km} км).", en: "Sorry, we don't deliver here — outside the zone ({km} km)." },
  "Qo'shimcha (uy/kvartira, mo'ljal) — ixtiyoriy": { ru: "Дополнительно (дом/квартира, ориентир) — необязательно", en: "Extra (house/apt, landmark) — optional" },
  "Masalan: 3-uy, 2-qavat, do'kon yonida": { ru: "Напр.: дом 3, этаж 2, рядом с магазином", en: "e.g. house 3, floor 2, near the shop" },
  "Olib ketish manzili: {addr}": { ru: "Адрес самовывоза: {addr}", en: "Pickup address: {addr}" },
  "Qachon kerak?": { ru: "Когда нужно?", en: "When do you need it?" },
  "Hozir": { ru: "Сейчас", en: "Now" },
  "Belgilangan vaqt": { ru: "Назначенное время", en: "Scheduled time" },
  "To'lov (buyurtma olganda)": { ru: "Оплата (при получении)", en: "Payment (on delivery)" },
  "Naqd": { ru: "Наличные", en: "Cash" },
  "Karta": { ru: "Карта", en: "Card" },
  "Izoh (ixtiyoriy)": { ru: "Комментарий (необязательно)", en: "Note (optional)" },
  "Masalan: piyozsiz, achchiqroq": { ru: "Напр.: без лука, поострее", en: "e.g. no onion, spicier" },
  "Yuborilmoqda...": { ru: "Отправка...", en: "Sending..." },
  "Buyurtma berish": { ru: "Заказать", en: "Place order" },

  // --- Tayyor / buyurtmalarim ---
  "Buyurtma #{n} qabul qilindi!": { ru: "Заказ #{n} принят!", en: "Order #{n} received!" },
  "Jami": { ru: "Итого", en: "Total" },
  "Operator tez orada tasdiqlaydi. Holat o'zgarganda Telegram orqali xabar beramiz.": { ru: "Оператор скоро подтвердит. Об изменении статуса сообщим в Telegram.", en: "An operator will confirm soon. We'll notify you in Telegram when the status changes." },
  "Operator tez orada siz bilan bog'lanadi. Holatni shu sahifadagi \"Buyurtmalarim\" bo'limida kuzatishingiz mumkin.": { ru: "Оператор скоро свяжется с вами. Статус можно отслеживать в разделе «Мои заказы» на этой странице.", en: "An operator will contact you soon. Track the status in the \"My orders\" section on this page." },
  "Holatni Telegram'da kuzatish": { ru: "Следить за статусом в Telegram", en: "Track status in Telegram" },
  "Buyurtmalarim": { ru: "Мои заказы", en: "My orders" },
  "Menyuga qaytish": { ru: "Вернуться в меню", en: "Back to menu" },
  "Yuklanmoqda...": { ru: "Загрузка...", en: "Loading..." },
  "Hali buyurtma bermagansiz": { ru: "Вы ещё не делали заказов", en: "No orders yet" },
  "Rejalashtirilgan: {dt}": { ru: "Запланировано: {dt}", en: "Scheduled: {dt}" },
  "Kuryer yo'lda — tez orada yetib boradi": { ru: "Курьер в пути — скоро будет", en: "Courier is on the way — arriving soon" },
  "Taxminan {a}–{b} daqiqada yetkazamiz": { ru: "Доставим примерно за {a}–{b} мин", en: "We'll deliver in about {a}–{b} min" },
  "Taxminan {a}–{b} daqiqada tayyor bo'ladi": { ru: "Будет готово примерно за {a}–{b} мин", en: "Ready in about {a}–{b} min" },
  "Yana buyurtma": { ru: "Повторить заказ", en: "Reorder" },
  "Qo'ng'iroq": { ru: "Позвонить", en: "Call" },
  "Bekor qilish": { ru: "Отменить", en: "Cancel" },
  "Yangilash": { ru: "Обновить", en: "Refresh" },

  // --- Mahsulot / kartalar ---
  "Savatga qo'shish": { ru: "В корзину", en: "Add to cart" },
  "Promo-kod": { ru: "Промокод", en: "Promo code" },
  "Promo-kodlar": { ru: "Промокоды", en: "Promo codes" },
  "buyurtma vaqtida kiriting": { ru: "введите при заказе", en: "enter at checkout" },
  "Nusxalash": { ru: "Копировать", en: "Copy" },
  "nusxalandi": { ru: "скопировано", en: "copied" },
  "Qo'llash": { ru: "Применить", en: "Apply" },
  "Olib tashlash": { ru: "Убрать", en: "Remove" },
  "Kodingiz bo'lsa kiriting": { ru: "Введите промокод", en: "Enter your code" },
  "Promo-kod qo'llandi": { ru: "Промокод применён", en: "Promo code applied" },
  "Kod ishlamadi": { ru: "Код не сработал", en: "Code didn't work" },
  "Kodni tekshirib bo'lmadi": { ru: "Не удалось проверить код", en: "Couldn't check the code" },
  "Yopish": { ru: "Закрыть", en: "Close" },
  "Kamaytirish": { ru: "Уменьшить", en: "Decrease" },
  "Ko'paytirish": { ru: "Увеличить", en: "Increase" },
  "Mahsulotlar": { ru: "Блюда", en: "Items" },

  // --- Holat yorliqlari (sayt; bot o'zbekcha qoladi) ---
  "🆕 Yangi": { ru: "🆕 Новый", en: "🆕 New" },
  "👨‍🍳 Tayyorlanmoqda": { ru: "👨‍🍳 Готовится", en: "👨‍🍳 Preparing" },
  "✅ Tayyor": { ru: "✅ Готово", en: "✅ Ready" },
  "🚗 Yo'lda": { ru: "🚗 В пути", en: "🚗 On the way" },
  "📦 Topshirildi": { ru: "📦 Доставлено", en: "📦 Delivered" },
  "❌ Bekor qilindi": { ru: "❌ Отменён", en: "❌ Cancelled" },
  "Qabul": { ru: "Приём", en: "Placed" },
  "Tasdiq": { ru: "Подтв.", en: "Confirmed" },
  "Tayyor": { ru: "Готово", en: "Ready" },
  "Yo'lda": { ru: "В пути", en: "On the way" },
  "Topshir.": { ru: "Выдача", en: "Delivered" },

  // --- Toast / tasdiqlar ---
  "{name} savatga qo'shildi": { ru: "{name} добавлено в корзину", en: "{name} added to cart" },
  "🔔 Buyurtma holati yangilandi": { ru: "🔔 Статус заказа обновлён", en: "🔔 Order status updated" },
  "Bu taomlar hozir mavjud emas": { ru: "Этих блюд сейчас нет", en: "These dishes are unavailable now" },
  "Savatga qo'shildi · {n} ta taom hozir yo'q": { ru: "Добавлено в корзину · {n} блюд сейчас нет", en: "Added to cart · {n} dishes unavailable now" },
  "Savatga qo'shildi": { ru: "Добавлено в корзину", en: "Added to cart" },
  "Buyurtma bekor qilindi": { ru: "Заказ отменён", en: "Order cancelled" },
  "Bekor qilib bo'lmadi": { ru: "Не удалось отменить", en: "Couldn't cancel" },
  "#{n} buyurtmani bekor qilasizmi?": { ru: "Отменить заказ #{n}?", en: "Cancel order #{n}?" },

  // --- Validatsiya ---
  "Ismingizni kiriting": { ru: "Введите ваше имя", en: "Enter your name" },
  "Telefon raqamingizni to'liq kiriting": { ru: "Введите полный номер телефона", en: "Enter your full phone number" },
  "Yetkazish nuqtasini xaritada belgilang": { ru: "Отметьте точку доставки на карте", en: "Mark the delivery point on the map" },
  "Afsus, bu joyda xizmatimiz hozircha mavjud emas. Yetkazib berish faqat {km} km radiusda. Iltimos, yetkazish nuqtasini zona ichida belgilang.": { ru: "Увы, здесь доставка пока недоступна. Доставка только в радиусе {km} км. Отметьте точку внутри зоны.", en: "Sorry, we don't deliver here yet. Delivery only within {km} km. Please pick a point inside the zone." },
  "Buyurtma vaqtini tanlang": { ru: "Выберите время заказа", en: "Choose the order time" },
  "Vaqt kamida 10 daqiqa keyin bo'lsin": { ru: "Время — не раньше чем через 10 минут", en: "Time must be at least 10 minutes from now" },
  "Xatolik yuz berdi": { ru: "Произошла ошибка", en: "Something went wrong" },
  "Menyuni yuklab bo'lmadi. Internetni tekshirib, qayta oching.": { ru: "Не удалось загрузить меню. Проверьте интернет и откройте снова.", en: "Couldn't load the menu. Check your connection and try again." },

  // --- Xarita (MapPicker) ---
  "Pinni suring yoki xaritaga bosib yetkazish nuqtasini belgilang": { ru: "Перетащите метку или нажмите на карту, чтобы указать точку доставки", en: "Drag the pin or tap the map to set the delivery point" },
  "Mening joylashuvim": { ru: "Моё местоположение", en: "My location" },
};

/** Berilgan tilga tarjima qiladi; `{x}` o'rinbosarlarni `vars` bilan almashtiradi. */
export function tr(lang: Lang, uz: string, vars?: Record<string, string | number>): string {
  let out = lang === "uz" ? uz : T[uz]?.[lang] ?? uz;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  }
  return out;
}
