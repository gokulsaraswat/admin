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
        source: "/manifest.webmanifest",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(), payment=()" },
          // The live admin is embedded directly in a Muse Space, so framing stays
          // explicitly allowed (no X-Frame-Options / restrictive frame-ancestors).
          { key: "Content-Security-Policy", value: "frame-ancestors *" },
        ],
      },
    ];
  },
};

export default nextConfig;
