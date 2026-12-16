// Do'konning "hozir ochiqmi" holati. Avtomatik jadval yoqilgan bo'lsa — joriy
// vaqtga qarab hisoblanadi; aks holda qo'lda qo'yilgan `isOpen` ishlatiladi.
// Server (orders, menu) va mijoz (settings jonli holat) birgalikda shu faylni ishlatadi.

export interface HoursLike {
  isOpen?: boolean;
  autoHours?: boolean;
  openTime?: string | null; // "HH:MM"
  closeTime?: string | null; // "HH:MM"
  manualClosed?: boolean; // qo'lda vaqtincha yopish — hamma narsadan ustun
}

/** Toshkent (UTC+5, yoz/qish vaqti yo'q) bo'yicha yarim tundan hozirgacha daqiqalar. */
function tashkentMinutesNow(now = Date.now()): number {
  const utcMin = Math.floor(now / 60000);
  return (((utcMin + 5 * 60) % 1440) + 1440) % 1440;
}

/** "HH:MM" ni yarim tundan daqiqaga aylantiradi; noto'g'ri bo'lsa fallback. */
export function parseHM(s: string | null | undefined, fallback: number): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((s ?? "").trim());
  if (!m) return fallback;
  const h = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return h * 60 + min;
}

/**
 * Do'kon ayni damda ochiqmi?
 * - autoHours o'chiq → qo'lda qo'yilgan isOpen.
 * - autoHours yoq → openTime–closeTime oralig'i (yarim tundan oshsa ham to'g'ri ishlaydi).
 */
export function isOpenNow(s: HoursLike, now = Date.now()): boolean {
  if (s.manualClosed) return false; // qo'lda vaqtincha yopilgan — jadvaldan qat'i nazar
  if (!s.autoHours) return !!s.isOpen;
  const open = parseHM(s.openTime, 10 * 60);
  const close = parseHM(s.closeTime, 23 * 60);
  if (open === close) return true; // 24 soat
  const t = tashkentMinutesNow(now);
  return close > open ? t >= open && t < close : t >= open || t < close;
}

/** Banner uchun ish vaqti matni: avto bo'lsa "10:00 – 23:00", aks holda erkin matn. */
export function hoursText(s: HoursLike & { workHours?: string }): string {
  if (s.autoHours && s.openTime && s.closeTime) return `${s.openTime} – ${s.closeTime}`;
  return s.workHours ?? "";
}
