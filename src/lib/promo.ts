import { som } from "./format";

// Promo-kod hisob-kitobi — server (buyurtma, validate API) va mijoz (checkout
// jonli ko'rsatish) birgalikda ishlatadi. Faqat sof funksiyalar, DB'siz.

export interface PromoLike {
  code?: string;
  type?: "percent" | "fixed";
  value?: number;
  minOrder?: number;
  maxUses?: number;
  usedCount?: number;
  active?: boolean;
  expiresAt?: string | Date | null;
}

/** Kodni bir xil ko'rinishga keltiradi (katta harf, bo'shliqsiz). */
export function normalizeCode(code: string): string {
  return (code || "").toUpperCase().replace(/\s+/g, "").trim();
}

/** Kod bergan chegirma (so'm). Hech qachon itemsTotal dan oshmaydi. */
export function promoDiscountAmount(p: PromoLike, itemsTotal: number): number {
  if (!p?.value || itemsTotal <= 0) return 0;
  const d = p.type === "fixed" ? p.value : Math.round((itemsTotal * p.value) / 100);
  return Math.max(0, Math.min(Math.round(d), itemsTotal));
}

/** Kod shu buyurtmaga amal qiladimi? Xato bo'lsa — sababi (uz), aks holda null. */
export function promoError(p: PromoLike | null | undefined, itemsTotal: number, now = Date.now()): string | null {
  if (!p || !p.active) return "Bunday kod yo'q yoki faol emas";
  if (p.expiresAt && new Date(p.expiresAt).getTime() < now) return "Kod muddati tugagan";
  if (p.maxUses && (p.usedCount ?? 0) >= p.maxUses) return "Bu kod ishlatilib bo'lingan";
  if (p.minOrder && itemsTotal < p.minOrder) return `Bu kod ${som(p.minOrder)} dan boshlab amal qiladi`;
  return null;
}
