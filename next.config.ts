import type { NextConfig } from "next";

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    // The call check records from the mic on this site only.
    value: "camera=(), microphone=(self), geolocation=()",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
];

const PUBLIC_ASSET_CACHE = [
  {
    key: "Cache-Control",
    value: "public, max-age=604800, stale-while-revalidate=86400",
  },
];

const NO_STORE_CACHE = [
  {
    key: "Cache-Control",
    value: "no-store",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The one stylesheet (10 KB gzip) goes inline: it was the only render
  // blocking request before the hero paints on a phone.
  experimental: { inlineCss: true },
  // AVIF first, WebP fallback: cap deviceSizes at 1920 so phones/desktops never pull 3840.
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [65, 75],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [64, 96, 128, 256, 384, 512],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      // Unhashed art assets may be updated in place, so cache 7d with 1d SWR.
      {
        source: "/art/:path*",
        headers: PUBLIC_ASSET_CACHE,
      },
      // Unhashed brand logos may be updated in place, so cache 7d with 1d SWR.
      {
        source: "/logos/:path*",
        headers: PUBLIC_ASSET_CACHE,
      },
      // Unhashed root public images may be updated in place, so cache 7d with 1d SWR.
      {
        source: "/:file.webp",
        headers: PUBLIC_ASSET_CACHE,
      },
      {
        source: "/:file.png",
        headers: PUBLIC_ASSET_CACHE,
      },
      {
        source: "/:file.svg",
        headers: PUBLIC_ASSET_CACHE,
      },
      // API routes process private user input and must not be cached.
      {
        source: "/api/:path*",
        headers: NO_STORE_CACHE,
      },
    ];
  },
};

export default nextConfig;
