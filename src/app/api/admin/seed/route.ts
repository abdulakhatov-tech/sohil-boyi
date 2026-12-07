import { NextResponse } from "next/server";
import { adminRoute, ensureRole } from "@/lib/admin-api";
import { Category, Product } from "@/lib/models";

// Sohil bo'yi uchun namuna menyu. Narxlar taxminiy, admin paneldan o'zgartiriladi.
const SEED = [
  { name: "Shashlik", emoji: "🍢", products: [
    { name: "Qiyma shashlik", description: "Mol go'shti qiymasidan, ko'mir ustida", sizes: [["1 six", 18000]] },
    { name: "Kusok shashlik", description: "Mol go'shti bo'laklaridan, ko'mir ustida", sizes: [["1 six", 26000]] },
    { name: "Tovuq shashlik", description: "Tovuq go'shti, ko'mir ustida", sizes: [["1 six", 20000]] },
    { name: "Jigar shashlik", description: "Mol jigari, dumba bilan", sizes: [["1 six", 16000]] },
    { name: "Qovurg'a", description: "Qo'y qovurg'asi, ko'mir ustida", sizes: [["1 six", 30000]] },
  ]},
  { name: "Somsa", emoji: "🥟", products: [
    { name: "Go'shtli somsa", description: "Mol go'shti va piyoz, tandirda", sizes: [["", 10000]] },
    { name: "Tovuqli somsa", description: "Tovuq go'shti va piyoz", sizes: [["", 9000]] },
    { name: "Kartoshkali somsa", description: "Kartoshka va piyoz", sizes: [["", 7000]] },
  ]},
  { name: "Lavash", emoji: "🥙", products: [
    { name: "Lavash", description: "Mol go'shti, pomidor, bodring, chips, sous", sizes: [["Oddiy", 28000], ["Pishloqli", 32000]] },
    { name: "Tovuqli lavash", description: "Tovuq go'shti, sabzavot, sous", sizes: [["Oddiy", 26000], ["Pishloqli", 30000]] },
  ]},
  { name: "Ichimliklar", emoji: "🥤", products: [
    { name: "Coca-Cola", description: "", sizes: [["0.5 L", 8000], ["1 L", 14000], ["1.5 L", 18000]] },
    { name: "Ayron", description: "", sizes: [["", 6000]] },
    { name: "Choy", description: "", sizes: [["", 3000]] },
  ]},
  { name: "Souslar", emoji: "🥫", products: [
    { name: "Ketchup", description: "", sizes: [["", 3000]] },
    { name: "Sarimsoqli sous", description: "", sizes: [["", 3000]] },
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
