import type { NextConfig } from "next";

// Barcha yo'llarga qo'yiladigan xavfsizlik sarlavhalari.
const COMMON_SECURITY_HEADERS = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // MapPicker navigator.geolocation ishlatadi → geolocation=(self) shart.
    value: "geolocation=(self), camera=(), microphone=(), payment=()",
  },
  {
    // Hali majburiy emas — avval kuzatamiz (konsol report), keyin majburiy qilsa bo'ladi.
    key: "Content-Security-Policy-Report-Only",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://telegram.org",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://res.cloudinary.com https://*.tile.openstreetmap.org",
      "connect-src 'self'",
      "font-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // "X-Powered-By: Next.js" sarlavhasini olib tashlaymiz (xavfsizlik/Best Practices).
  poweredByHeader: false,
  images: {
    // Rasmlar allaqachon Cloudinary'da (f_auto,q_auto,c_limit,w_) optimallashtirilgan,
    // logolar /public da. Vercel Image Optimization kvotasini behuda sarflamaymiz.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async headers() {
    return [
      // Umumiy xavfsizlik sarlavhalari — barcha yo'llar.
      { source: "/:path*", headers: COMMON_SECURITY_HEADERS },
      // /app Telegram iframe'ida ochiladi: framing'ni Telegram'ga ruxsat berib
      // majburiy cheklaymiz (X-Frame-Options QO'YILMAYDI).
      {
        source: "/app/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
          },
        ],
      },
      {
        source: "/app",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
          },
        ],
      },
      // Qolgan barcha yo'llar (jumladan /admin) — hech qayerda iframe'ga tushmaydi.
      {
        source: "/((?!app).*)",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
};

export default nextConfig;
