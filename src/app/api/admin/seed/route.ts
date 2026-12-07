import { NextResponse } from "next/server";
import { adminRoute, ensureRole } from "@/lib/admin-api";
import { Category, Product } from "@/lib/models";
import { SEED } from "@/lib/seed-data";

export const POST = adminRoute(async () => {
  await ensureRole("superadmin");
  if ((await Category.countDocuments()) > 0) {
    return NextResponse.json({ error: "Menyu bo'sh emas, namuna faqat bo'sh menyuga yuklanadi" }, { status: 400 });
  }
  for (const [ci, c] of SEED.entries()) {
    const cat = await Category.create({ name: c.name, emoji: c.emoji, sort: ci });
    await Product.insertMany(
      c.products.map((p, pi) => ({
        categoryId: cat._id, name: p.name, description: p.description, sort: pi,
        sizes: p.sizes.map(([label, price]) => ({ label, price })),
      })),
    );
  }
  return NextResponse.json({ ok: true });
});
