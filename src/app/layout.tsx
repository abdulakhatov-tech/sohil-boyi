import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_URL = (process.env.APP_URL || "https://sohil-boyi.vercel.app").replace(/\/$/, "");
const SITE_NAME = "Sohil bo'yi";
const DESCRIPTION =
  "Sohil bo'yi — issiq shashlik, somsa va lavash. Onlayn buyurtma bering, biz tez yetkazib beramiz. Telegramsiz ham, to'g'ridan-to'g'ri saytdan.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — shashlik, somsa va lavash yetkazib berish`,
    template: `%s — ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["shashlik", "somsa", "lavash", "fast food", "yetkazib berish", "Zafarobod", "Sohil bo'yi", "buyurtma", "online buyurtma"],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "food",
  alternates: { canonical: "/" },
  formatDetection: { telephone: true, address: true, email: false },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "uz_UZ",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — shashlik, somsa va lavash yetkazib berish`,
    description: DESCRIPTION,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary",
    title: `${SITE_NAME} — shashlik, somsa va lavash yetkazib berish`,
    description: DESCRIPTION,
    images: ["/icon-512.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14100d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
