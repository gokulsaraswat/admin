import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: { optimizePackageImports: ["@gokulsaraswat/ui"] },
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 2678400 },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // Browsers/iOS probe these exact paths; serve the generated icon instead of
    // the sign-in redirect the auth proxy would otherwise return as HTML.
    return [
      { source: "/apple-touch-icon.png", destination: "/icons/180" },
      { source: "/apple-touch-icon-precomposed.png", destination: "/icons/180" },
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        // Generated icon: cache a day (SW also caches it) instead of
        // re-rendering the PNG on every probe.
        source: "/icons/:size",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/manifest.webmanifest",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(), payment=(), usb=(), serial=(), bluetooth=(), display-capture=()" },
          // The live admin is embedded directly in a Muse Space, so framing stays
          // explicitly allowed (no X-Frame-Options / restrictive frame-ancestors).
          { key: "Content-Security-Policy", value: "frame-ancestors *; base-uri 'self'; object-src 'none'" },
        ],
      },
    ];
  },
};

export default nextConfig;
