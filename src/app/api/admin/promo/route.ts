import { NextResponse } from "next/server";
import { adminRoute, ensureRole } from "@/lib/admin-api";
import { PromoCode } from "@/lib/models";
import { promoInput } from "@/lib/validators";
import { normalizeCode } from "@/lib/promo";

export const dynamic = "force-dynamic";

export const GET = adminRoute(async () => {
  await ensureRole("owner");
  const promos = await PromoCode.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ promos });
});

export const POST = adminRoute(async (req: Request) => {
  await ensureRole("owner");
  const data = promoInput.parse(await req.json());
  const code = normalizeCode(data.code);
  const exists = await PromoCode.findOne({ code }).lean();
  if (exists) return NextResponse.json({ error: "Bunday kod allaqachon bor" }, { status: 400 });
  const promo = await PromoCode.create({ ...data, code });
  return NextResponse.json({ promo });
});
