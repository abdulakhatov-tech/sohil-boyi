// Namuna menyuni bazaga yuklaydi (faqat menyu bo'sh bo'lsa).
// Ishga tushirish: node --env-file=.env.local --import tsx scripts/seed.ts
import { connectDB } from "../src/lib/db";
import { Category, Product } from "../src/lib/models";
import { SEED } from "../src/lib/seed-data";

async function main() {
  await connectDB();
  const existing = await Category.countDocuments();
  if (existing > 0) {
    console.log(`Menyu bo'sh emas (${existing} kategoriya) — o'tkazib yuborildi.`);
    process.exit(0);
  }
  let products = 0;
  for (const [ci, c] of SEED.entries()) {
    const cat = await Category.create({ name: c.name, emoji: c.emoji, sort: ci });
    await Product.insertMany(
      c.products.map((p, pi) => ({
        categoryId: cat._id,
        name: p.name,
        description: p.description,
        sort: pi,
        sizes: p.sizes.map(([label, price]) => ({ label, price })),
      })),
    );
    products += c.products.length;
  }
  console.log(`Yuklandi: ${SEED.length} kategoriya, ${products} mahsulot.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
