import mongoose from "mongoose";
import { connectDB } from "./db";

export interface DbUsage { usedMB: number; limitMB: number; pct: number }

/**
 * Bazaning joriy hajmi. Atlas bepul (M0) chegarasi 512 MB (DB_LIMIT_MB bilan
 * o'zgartirsa bo'ladi). "Egallangan" = ma'lumot + indeks hajmi (taxminiy).
 * Xato bo'lsa null — hisobotni bloklamaydi.
 */
export async function getDbUsage(): Promise<DbUsage | null> {
  try {
    await connectDB();
    const db = mongoose.connection.db;
    if (!db) return null;
    const stats = (await db.stats()) as { dataSize?: number; indexSize?: number };
    const usedBytes = (stats.dataSize ?? 0) + (stats.indexSize ?? 0);
    const limitMB = Number(process.env.DB_LIMIT_MB) || 512;
    const usedMB = Math.round((usedBytes / (1024 * 1024)) * 10) / 10;
    const pct = Math.min(100, Math.round((usedMB / limitMB) * 100));
    return { usedMB, limitMB, pct };
  } catch {
    return null;
  }
}

/** Kunlik hisobot uchun bitta qator; 80% dan oshsa ogohlantirish qo'shiladi. */
export function dbUsageLine(u: DbUsage | null): string {
  if (!u) return "";
  let line = `\n\n💾 Baza: ${u.usedMB} / ${u.limitMB} MB (${u.pct}%)`;
  if (u.pct >= 80) {
    line += `\n⚠️ Baza to'lib qolmoqda! Sozlamalar → 🧹 "Buyurtmalarni tozalash" orqali eski buyurtmalarni o'chiring.`;
  }
  return line;
}
