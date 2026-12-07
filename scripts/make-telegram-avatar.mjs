// Telegram bot va buyurtmalar guruhi uchun avatar (doira shaklida kesiladi).
// Ishga tushirish: node scripts/make-telegram-avatar.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = join(import.meta.dirname, "..");

// Doira kesimiga mo'ljallangan kompozitsiya: fon to'liq to'ladi (burchaklarda bo'sh joy yo'q),
// muhim elementlar (RD + shashlik) markazda, chetki doiradan uzoqda.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="75%">
      <stop offset="0%" stop-color="#ff7a2a"/>
      <stop offset="62%" stop-color="#ff6a1a"/>
      <stop offset="100%" stop-color="#e25600"/>
    </radialGradient>
  </defs>

  <!-- Fon: to'liq to'ladi, doira kesilganda burchak qolmaydi -->
  <rect width="512" height="512" fill="url(#bg)"/>

  <!-- Nozik ichki halqa — doira ichida chuqurlik beradi -->
  <circle cx="256" cy="256" r="232" fill="none" stroke="#1a120b" stroke-opacity="0.14" stroke-width="10"/>

  <!-- RD — markazda, yaxshi o'qiladigan qalin shrift -->
  <text x="256" y="268" text-anchor="middle"
        font-family="'Helvetica Neue', Arial, 'DejaVu Sans', sans-serif"
        font-weight="800" font-size="224" fill="#1a120b" letter-spacing="2">RD</text>

  <!-- Shashlik motivi — RD ostida, doira ichida xavfsiz zonada -->
  <g>
    <rect x="118" y="352" width="276" height="13" rx="6.5" fill="#2a1a0c"/>
    <rect x="178" y="333" width="50" height="50" rx="12" fill="#7a3b16"/>
    <rect x="231" y="333" width="50" height="50" rx="12" fill="#8f4a1a"/>
    <rect x="284" y="333" width="50" height="50" rx="12" fill="#7a3b16"/>
  </g>
</svg>`;

const targets = [
  ["telegram/sohil-boyi-avatar.png", 1024], // Telegram'ga yuklash uchun yuqori sifat
  ["telegram/sohil-boyi-avatar-512.png", 512],
];

const buf = Buffer.from(svg);
for (const [rel, size] of targets) {
  const out = join(ROOT, rel);
  mkdirSync(dirname(out), { recursive: true });
  await sharp(buf, { density: 400 }).resize(size, size).png().toFile(out);
  console.log(`✓ ${rel} (${size}px)`);
}
console.log("Tayyor — telegram/ papkasida.");
