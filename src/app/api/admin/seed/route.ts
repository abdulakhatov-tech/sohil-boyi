import { NextResponse } from "next/server";
import { adminRoute, ensureRole } from "@/lib/admin-api";
import { Category, Product } from "@/lib/models";

// Sohil bo'yi uchun namuna menyu. Narxlar taxminiy, admin paneldan o'zgartiriladi.
const SEED = [
  { name: "Osh", emoji: "🍚", products: [
    { name: "Porsaboy osh", description: "An'anaviy palov, go'sht bilan", sizes: [["1 porsiya", 28000]] },
  ]},
  { name: "Milliy taomlar", emoji: "🍲", products: [
    { name: "Mastava", description: "Guruchli issiq sho'rva", sizes: [["1 porsiya", 22000]] },
    { name: "Qovurma lag'mon", description: "Qo'lda cho'zilgan lag'mon, qovurilgan", sizes: [["1 porsiya", 30000]] },
    { name: "Go'ja", description: "An'anaviy go'ja taomi", sizes: [["1 porsiya", 20000]] },
    { name: "Qayla", description: "Go'sht va sabzavotli qayla", sizes: [["1 porsiya", 32000]] },
  ]},
  { name: "Manti va somsa", emoji: "🥟", products: [
    { name: "Manti", description: "Bug'da pishirilgan, go'shtli", sizes: [["1 dona", 5000], ["5 dona", 24000]] },
    { name: "Chuchvara", description: "Mayda chuchvara, qaynatilgan", sizes: [["1 porsiya", 22000]] },
    { name: "Somsa", description: "Go'shtli somsa, tandirda", sizes: [["1 dona", 8000]] },
  ]},
  { name: "Shashlik", emoji: "🍢", products: [
    { name: "Qiyma shashlik", description: "Mol go'shti qiymasidan, ko'mir ustida", sizes: [["1 six", 15000]] },
    { name: "Tovuq shashlik", description: "Tovuq go'shti, ko'mir ustida", sizes: [["1 six", 18000]] },
    { name: "Kuska shashlik", description: "Mol go'shti bo'laklaridan", sizes: [["1 six", 25000]] },
    { name: "Ordak shashlik", description: "O'rdak go'shti, ko'mir ustida", sizes: [["1 six", 22000]] },
  ]},
  { name: "Nonushta", emoji: "🍳", products: [
    { name: "Sosiska va tuxum", description: "Qovurilgan sosiska va tuxum", sizes: [["1 porsiya", 20000]] },
  ]},
  { name: "Ichimliklar", emoji: "🥤", products: [
    { name: "Kompot", description: "Uy kompoti", sizes: [["1 L", 10000]] },
    { name: "Choy", description: "", sizes: [["1 choynak", 4000]] },
    { name: "Coca-Cola", description: "", sizes: [["0.5 L", 8000], ["1 L", 14000]] },
  ]},
] as const;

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
