// "Sohil bo'yi" (RD) logosini SVG'dan PNG'larga aylantiradi.
// Ishga tushirish: node scripts/make-logo.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = join(import.meta.dirname, "..");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#ff6a1a"/>
  <rect y="356" width="512" height="156" fill="#e25600"/>
  <text x="256" y="300" text-anchor="middle" font-family="'Helvetica Neue', Arial, 'DejaVu Sans', sans-serif" font-weight="800" font-size="236" fill="#1a120b" letter-spacing="2">RD</text>
  <g>
    <rect x="64" y="402" width="384" height="15" rx="7.5" fill="#2a1a0c"/>
    <rect x="150" y="381" width="58" height="56" rx="13" fill="#7a3b16"/>
    <rect x="227" y="381" width="58" height="56" rx="13" fill="#8f4a1a"/>
    <rect x="304" y="381" width="58" height="56" rx="13" fill="#7a3b16"/>
  </g>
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
