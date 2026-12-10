import { NextResponse } from "next/server";
import { z } from "zod";
import { adminRoute, ensureRole } from "@/lib/admin-api";
import { Order, OrderStatus } from "@/lib/models";

export const dynamic = "force-dynamic";

// Faqat tugallangan/bekor qilingan buyurtmalar o'chiriladi — faol buyurtmalarga tegilmaydi
const DELETABLE: OrderStatus[] = ["done", "cancelled"];
const ACTIVE: OrderStatus[] = ["new", "accepted", "ready", "on_way"];

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Sana YYYY-MM-DD ko'rinishida bo'lsin");

/** Toshkent (UTC+5) kun chegaralari. from 00:00:00 — to 23:59:59.999 (ikkalasi ham kiritiladi). */
function range(from: string, to: string) {
  const start = new Date(`${from}T00:00:00.000+05:00`);
  const end = new Date(`${to}T23:59:59.999+05:00`);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new Error("Sana noto'g'ri");
  if (start > end) throw new Error("Boshlanish sanasi tugash sanasidan keyin bo'lmasin");
  return { start, end };
}

function parseQuery(req: Request) {
  const p = new URL(req.url).searchParams;
  const { from, to } = z.object({ from: dateStr, to: dateStr }).parse({ from: p.get("from"), to: p.get("to") });
  return { from, to, ...range(from, to) };
}

/** Ko'rib chiqish: oraliqda nechta o'chiriladi va nechta faol (saqlanadi). */
export const GET = adminRoute(async (req: Request) => {
  await ensureRole("owner");
  const { start, end } = parseQuery(req);
  const inRange = { createdAt: { $gte: start, $lte: end } };
  const [deletable, active] = await Promise.all([
    Order.countDocuments({ ...inRange, status: { $in: DELETABLE } }),
    Order.countDocuments({ ...inRange, status: { $in: ACTIVE } }),
  ]);
  return NextResponse.json({ deletable, active });
});

/** O'chirish: oraliqdagi tugallangan/bekor qilingan buyurtmalar. Faol buyurtmalar saqlanadi. */
export const DELETE = adminRoute(async (req: Request) => {
  await ensureRole("owner");
  const { start, end } = parseQuery(req);
  const r = await Order.deleteMany({ createdAt: { $gte: start, $lte: end }, status: { $in: DELETABLE } });
  return NextResponse.json({ deleted: r.deletedCount ?? 0 });
});
