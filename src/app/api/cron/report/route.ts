import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSettings } from "@/lib/models";
import { adminChatId, tgApi } from "@/lib/orders";
import { getStats, statsText } from "@/lib/stats";
import { dbUsageLine, getDbUsage } from "@/lib/db-usage";

export const dynamic = "force-dynamic";

/** Kunlik hisobot. Vercel Cron yoki istalgan tashqi cron shu manzilni chaqiradi. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await connectDB();
  const chatId = await adminChatId();
  if (!chatId) return NextResponse.json({ error: "Admin guruh sozlanmagan" }, { status: 400 });
  const s = await getSettings();
  const [stats, usage] = await Promise.all([getStats(1), getDbUsage()]);
  await tgApi().sendMessage(chatId, statsText(stats, s.shopName) + dbUsageLine(usage));
  return NextResponse.json({ ok: true });
}
