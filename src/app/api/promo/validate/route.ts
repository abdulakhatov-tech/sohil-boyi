import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { PromoCode } from "@/lib/models";
import { normalizeCode, promoDiscountAmount, promoError } from "@/lib/promo";

export const dynamic = "force-dynamic";

// Mijoz checkout'da kodni tekshiradi (ommaviy). Hisoblash shu yerda ham, buyurtma
// yaratishda ham serverda — klient qiymatiga ishonilmaydi (bu faqat ko'rsatish uchun).
export async function POST(req: Request) {
  try {
    await connectDB();
    const { code, itemsTotal } = z
      .object({ code: z.string().trim().min(1).max(24), itemsTotal: z.number().int().min(0) })
      .parse(await req.json());

    const promo = await PromoCode.findOne({ code: normalizeCode(code) }).lean();
    const err = promoError(promo, itemsTotal);
    if (err) return NextResponse.json({ ok: false, error: err });

    return NextResponse.json({
      ok: true,
      code: promo!.code,
      type: promo!.type,
      value: promo!.value,
      minOrder: promo!.minOrder ?? 0,
      discount: promoDiscountAmount(promo!, itemsTotal),
      label: promo!.label ?? "",
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Noto'g'ri so'rov" }, { status: 400 });
  }
}
