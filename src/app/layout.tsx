import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import { ThemeProvider } from "@/components/ThemeProvider";

const SITE_URL = (process.env.APP_URL || "https://sohil-boyi.vercel.app").replace(/\/$/, "");
const SITE_NAME = "Sohil bo'yi";
const DESCRIPTION =
  "Sohil bo'yi — milliy taomlar: osh, mastava, manti va shashlik. Onlayn buyurtma bering, biz tez yetkazib beramiz. Telegramsiz ham, to'g'ridan-to'g'ri saytdan.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — milliy taomlar yetkazib berish`,
    template: `%s — ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["milliy taomlar", "osh", "palov", "shashlik", "somsa", "manti", "yetkazib berish", "Zafarobod", "Sohil bo'yi", "buyurtma", "online buyurtma"],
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
    title: `${SITE_NAME} — milliy taomlar yetkazib berish`,
    description: DESCRIPTION,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary",
    title: `${SITE_NAME} — milliy taomlar yetkazib berish`,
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
      <head>
        {/* Saqlangan mavzuni paint'dan oldin qo'yamiz (FOUC/rang sakrashining oldini oladi). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('gg_theme_v1');if(t==='crimson')document.documentElement.dataset.theme=t;}catch(e){}",
          }}
        />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <LangProvider>{children}</LangProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
