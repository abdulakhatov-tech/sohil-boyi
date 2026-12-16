import { NextResponse } from "next/server";
import { adminRoute, ensureRole } from "@/lib/admin-api";
import { Customer } from "@/lib/models";

export const dynamic = "force-dynamic";

// Botga kirgan / buyurtma bergan mijozlar ro'yxati + qisqa statistika (faqat Egasi).
export const GET = adminRoute(async (req: Request) => {
  await ensureRole("owner");
  const q = (new URL(req.url).searchParams.get("q") || "").trim();

  const filter: Record<string, unknown> = {};
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const digits = q.replace(/\D/g, "");
    filter.$or = [{ name: rx }, { username: rx }, { phone: rx }, ...(digits ? [{ tgId: Number(digits) }] : [])];
  }

  const [total, subscribed, ordered, customers] = await Promise.all([
    Customer.countDocuments({}),
    Customer.countDocuments({ promoOptOut: { $ne: true }, botBlocked: { $ne: true } }),
    Customer.countDocuments({ ordersCount: { $gt: 0 } }),
    Customer.find(filter).sort({ createdAt: -1 }).limit(300).lean(),
  ]);

  return NextResponse.json({
    stats: { total, subscribed, ordered },
    shown: customers.length,
    customers: customers.map((c) => ({
      id: String(c._id),
      tgId: c.tgId,
      name: c.name ?? "",
      username: c.username ?? "",
      phone: c.phone ?? "",
      ordersCount: c.ordersCount ?? 0,
      subscribed: c.promoOptOut !== true,
      blocked: c.botBlocked === true,
      createdAt: c.createdAt,
    })),
  });
});
