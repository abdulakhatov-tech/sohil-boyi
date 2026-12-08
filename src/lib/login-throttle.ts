// Admin login uchun oddiy, xotiradagi brute-force cheklovi.
// Serverless'da instansiya bo'yicha (best-effort): cold start'da nollanadi va
// instansiyalar o'rtasida bo'linmaydi. Shunga qaramay bitta instansiyaga qarshi
// tezkor parol taxminini sezilarli sekinlashtiradi. (Tasdiqlangan qaror: xotirada.)

const WINDOW_MS = 10 * 60 * 1000; // 10 daqiqa oynasi
const MAX_FAILS = 5; // oynada necha xatodan keyin blok
const BLOCK_MS = 15 * 60 * 1000; // blok davomiyligi
const MAX_ENTRIES = 5000; // Map hajmini cheklash (xotira uchun)

type Entry = { count: number; firstAt: number; blockedUntil: number };

const attempts = new Map<string, Entry>();

/** Eskirgan yozuvlarni (bloki tugagan va oynasi o'tgan) tozalaymiz. */
function sweep(now: number) {
  if (attempts.size < MAX_ENTRIES) return;
  for (const [ip, e] of attempts) {
    if (e.blockedUntil < now && now - e.firstAt > WINDOW_MS) attempts.delete(ip);
  }
  // Agar hamon to'lib tursa — eng eski yozuvni olib tashlaymiz.
  if (attempts.size >= MAX_ENTRIES) {
    const oldest = attempts.keys().next().value;
    if (oldest) attempts.delete(oldest);
  }
}

/** Bloklangan bo'lsa qolgan soniyani (>0) qaytaradi, aks holda 0. */
export function checkThrottle(ip: string): number {
  const now = Date.now();
  const e = attempts.get(ip);
  if (e && e.blockedUntil > now) {
    return Math.ceil((e.blockedUntil - now) / 1000);
  }
  return 0;
}

/** Xato urinishni qayd etadi; chegaradan oshsa bloklaydi. */
export function registerFail(ip: string) {
  const now = Date.now();
  sweep(now);
  let e = attempts.get(ip);
  if (!e || now - e.firstAt > WINDOW_MS) {
    e = { count: 0, firstAt: now, blockedUntil: 0 };
  }
  e.count += 1;
  if (e.count >= MAX_FAILS) {
    e.blockedUntil = now + BLOCK_MS;
    e.count = 0;
    e.firstAt = now;
  }
  attempts.set(ip, e);
}

/** Muvaffaqiyatli login'da tozalaymiz. */
export function clearThrottle(ip: string) {
  attempts.delete(ip);
}
