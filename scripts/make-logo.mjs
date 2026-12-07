// "Sohil bo'yi" (RD) logosini SVG'dan PNG'larga aylantiradi.
// Ishga tushirish: node scripts/make-logo.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = join(import.meta.dirname, "..");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0e8c86"/>
  <rect y="352" width="512" height="160" fill="#0b6f6a"/>
  <path d="M28 372 q 36 -30 72 0 t 72 0 t 72 0 t 72 0 t 72 0 t 72 0" stroke="#f2d399" stroke-width="13" fill="none" stroke-linecap="round"/>
  <path d="M28 410 q 36 -26 72 0 t 72 0 t 72 0 t 72 0 t 72 0 t 72 0" stroke="#2dd4bf" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.8"/>
  <text x="256" y="292" text-anchor="middle" font-family="Georgia, 'Times New Roman', 'DejaVu Serif', serif" font-weight="700" font-size="232" fill="#f4fbfa" letter-spacing="6">RD</text>
</svg>`;

const targets = [
  ["public/logo.png", 512],
  ["public/logo-sm.png", 256],
  ["public/icon-192.png", 192],
  ["public/icon-512.png", 512],
  ["src/app/icon.png", 96],
  ["src/app/apple-icon.png", 180],
];

const buf = Buffer.from(svg);
for (const [rel, size] of targets) {
  const out = join(ROOT, rel);
  mkdirSync(dirname(out), { recursive: true });
  await sharp(buf, { density: 400 }).resize(size, size).png().toFile(out);
  console.log(`✓ ${rel} (${size}px)`);
}
console.log("Tayyor.");
