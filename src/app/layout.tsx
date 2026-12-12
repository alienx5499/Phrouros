import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { LanguageProvider } from "@/ui/LanguageContext";
import { SiteLoader, SiteLoaderScript } from "@/ui/SiteLoader";
import { SITE_URL } from "@/ui/siteUrl";
import "./globals.css";
import "./controls.css";
import "./header.css";
import "./scene.css";
import "./motion.css";
import "./keyframes.css";
import "./keyframes-pages.css";
import "./home.css";
import "./trust.css";
import "./help.css";
import "./verdict.css";
import "./form.css";
import "./footer.css";
import "./loader.css";

// Page-only styles (paid, results, pages, rescue-scene) are imported by
// their pages, so home does not carry them.

// Self-hosted: only the four Google Fonts files the pages use, with Google's
// unicode ranges. Through next/font/google every subset is declared, and Noto
// Sans's Devanagari face (99 KB) claimed the danda and ZWJ in Odia text before
// Noto Sans Oriya could. next/font needs literal options, hence the repeats.
// The variable files are declared once per weight, as Google does, so bold
// resolves exactly as before.
const wordmark = localFont({
  src: "./fonts/rozha-one-latin.woff2",
  weight: "400",
  variable: "--font-wordmark",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

const serifOr = localFont({
  src: "./fonts/noto-serif-oriya-700.woff2",
  weight: "700",
  variable: "--font-serif-or",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0951-0952, U+0964-0965, U+0B01-0B77, U+1CDA, U+1CF2, U+200C-200D, U+20B9, U+25CC",
    },
  ],
});

const sansOr = localFont({
  src: [
    { path: "./fonts/noto-sans-oriya.woff2", weight: "400" },
    { path: "./fonts/noto-sans-oriya.woff2", weight: "600" },
    { path: "./fonts/noto-sans-oriya.woff2", weight: "800" },
  ],
  variable: "--font-sans-or",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0951-0952, U+0964-0965, U+0B01-0B77, U+1CDA, U+1CF2, U+200C-200D, U+20B9, U+25CC",
    },
  ],
});

const sans = localFont({
  src: [
    { path: "./fonts/noto-sans-latin.woff2", weight: "400" },
    { path: "./fonts/noto-sans-latin.woff2", weight: "600" },
    { path: "./fonts/noto-sans-latin.woff2", weight: "700" },
  ],
  variable: "--font-sans",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Phrouros",
  description:
    "Check a suspicious message, get help fast if you already paid, and share with family. Odia first.",
  openGraph: {
    title: "Phrouros",
    description:
      "Check a suspicious message, get help fast if you already paid, and share with family. Odia first.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Phrouros" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Phrouros",
    description:
      "Check a suspicious message, get help fast if you already paid, and share with family. Odia first.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3e6c8",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  // Reading x-nonce opts pages into dynamic rendering so Next.js attaches
  // the per-request CSP nonce to its hydration scripts.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html
      lang="or"
      className={[wordmark, serifOr, sansOr, sans]
        .map((font) => font.variable)
        .join(" ")}
    >
      <head>
        <noscript>
          <style>{".site-loader{display:none}"}</style>
        </noscript>
      </head>
      <body>
        <SiteLoader />
        <LanguageProvider>{children}</LanguageProvider>
        <SiteLoaderScript nonce={nonce} />
      </body>
    </html>
  );
}
