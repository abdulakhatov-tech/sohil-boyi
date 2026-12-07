import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/lib/models";
import { userFromRequest } from "@/lib/telegram-auth";
import { updateOrderStatus, OrderError } from "@/lib/orders";

export const dynamic = "force-dynamic";

/** Mijoz o'z buyurtmasini bekor qiladi — faqat "new" (operator hali ko'rmagan) holatда. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { id?: string; token?: string } | null;
  const id = body?.id;
  if (!id || !Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Buyurtma topilmadi" }, { status: 400 });
  }

  await connectDB();
  const order = await Order.findById(id).select("+accessToken").lean<{
    _id: Types.ObjectId; status: string; accessToken?: string; customer?: { tgId?: number };
  }>();
  if (!order) return NextResponse.json({ error: "Buyurtma topilmadi" }, { status: 404 });

  // Egalik tekshiruvi: Telegram foydalanuvchisi yoki sayt tokeni
  const user = userFromRequest(req);
  const owns = user
    ? order.customer?.tgId === user.id
    : !!body?.token && !!order.accessToken && body.token === order.accessToken;
  if (!owns) return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });

  if (order.status !== "new") {
    return NextResponse.json(
      { error: "Buyurtmани endi bekor qilib bo'lmaydi — operator ko'rib chiqмoqда. Iltimos, qo'ng'iroq qiling." },
      { status: 409 },
    );
  }

  try {
    const updated = await updateOrderStatus(id, "cancelled", "mijoz");
    return NextResponse.json({ ok: true, status: updated.status });
  } catch (e) {
    const msg = e instanceof OrderError ? e.message : "Bekor qilib bo'lmadi";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
