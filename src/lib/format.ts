export const som = (n: number) =>
  Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so'm";

/** Chegirma foizi 0..90 oralig'iga keltiriladi. */
export function clampDiscount(percent?: number | null): number {
  return Math.max(0, Math.min(90, Math.round(percent ?? 0)));
}

/** Chegirma qo'llangan narx (butun songacha yaxlitlanadi). Server va klient bir xil hisoblaydi. */
export function discountedPrice(price: number, percent?: number | null): number {
  const pct = clampDiscount(percent);
  return pct ? Math.round((price * (100 - pct)) / 100) : price;
}

export const STATUS_LABEL: Record<string, string> = {
  new: "🆕 Yangi",
  accepted: "👨‍🍳 Tayyorlanmoqda",
  ready: "✅ Tayyor",
  on_way: "🚗 Yo'lda",
  done: "📦 Topshirildi",
  cancelled: "❌ Bekor qilindi",
};

// ---------- Mijozga ko'rsatiladigan bosqichlar (bot xabari ham, sayt ham shu manbadan) ----------
export const CUSTOMER_FLOW: Record<"delivery" | "pickup", string[]> = {
  delivery: ["new", "accepted", "ready", "on_way", "done"],
  pickup: ["new", "accepted", "ready", "done"],
};
/** Progress qatori uchun qisqa yorliqlar */
export const STEP_SHORT: Record<string, string> = {
  new: "Qabul",
  accepted: "Tasdiq",
  ready: "Tayyor",
  on_way: "Yo'lda",
  done: "Topshir.",
};
/** Joriy bosqich belgisi (o'tilganlar ✓, qolganlari bo'sh) */
export const STEP_EMOJI: Record<string, string> = {
  new: "🧾",
  accepted: "👨‍🍳",
  ready: "✅",
  on_way: "🚗",
  done: "📦",
};

export type StepState = "done" | "current" | "upcoming";
export interface OrderStep { key: string; label: string; emoji: string; state: StepState }

/** Buyurtma bosqichlari va ularning holati. `doneKeys` — bekor qilinganda o'tilgan bosqichlar. */
export function orderSteps(status: string, type: string, doneKeys?: string[]): OrderStep[] {
  const flow = CUSTOMER_FLOW[type === "pickup" ? "pickup" : "delivery"];
  if (status === "cancelled") {
    const done = new Set(doneKeys ?? []);
    return flow.map((k) => ({ key: k, label: STEP_SHORT[k], emoji: STEP_EMOJI[k], state: done.has(k) ? "done" : "upcoming" }));
  }
  const idx = flow.indexOf(status);
  return flow.map((k, i) => ({
    key: k,
    label: STEP_SHORT[k],
    emoji: STEP_EMOJI[k],
    state: idx >= 0 && i < idx ? "done" : i === idx ? "current" : "upcoming",
  }));
}

export const PAYMENT_LABEL: Record<string, string> = {
  cash: "💵 Naqd",
  click: "📲 Click",
  card: "💳 Karta (terminal)",
};

/** Holatlar orasidagi ruxsat etilgan o'tishlar */
export function nextStatuses(status: string, type: "delivery" | "pickup"): string[] {
  switch (status) {
    case "new":
      return ["accepted", "cancelled"];
    case "accepted":
      return ["ready", "cancelled"];
    case "ready":
      return type === "delivery" ? ["on_way", "cancelled"] : ["done", "cancelled"];
    case "on_way":
      return ["done"];
    default:
      return [];
  }
}

/** Toshkent vaqti (UTC+5) bo'yicha kun boshi */
export function tashkentDayStart(daysAgo = 0): Date {
  const offset = 5 * 60 * 60 * 1000;
  const now = new Date(Date.now() + offset);
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysAgo);
  return new Date(start - offset);
}

export function formatTime(d: Date | string) {
  return new Date(d).toLocaleString("ru-RU", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
