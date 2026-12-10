import { NextResponse } from "next/server";
import { adminRoute, ensureRole } from "@/lib/admin-api";
import { PromoCode } from "@/lib/models";
import { promoInput } from "@/lib/validators";
import { normalizeCode } from "@/lib/promo";

type P = { params: Promise<{ id: string }> };

export const PATCH = adminRoute(async (req: Request, { params }: P) => {
  await ensureRole("owner");
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  // Faqat yuborilgan maydonlar yangilanadi (masalan {active:false} bilan yoqib/o'chirish)
  const parsed = promoInput.partial().parse(body) as Record<string, unknown>;
  const data = Object.fromEntries(Object.keys(body).filter((k) => k in parsed).map((k) => [k, parsed[k]]));
  if (typeof data.code === "string") data.code = normalizeCode(data.code);
  const promo = await PromoCode.findByIdAndUpdate(id, data, { new: true });
  return NextResponse.json({ promo });
});

export const DELETE = adminRoute(async (_req: Request, { params }: P) => {
  await ensureRole("owner");
  const { id } = await params;
  await PromoCode.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
});
