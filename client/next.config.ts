import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Protocol URLs must retain their trailing slash. See the Phase 01.1 compatibility report.
  skipTrailingSlashRedirect: true,
  // Keep the OpenNext prerender cache read-only. Private routes also require
  // dynamic rendering and authorization when their handlers are added.
  async headers() {
    const headers = [
      { key: "Cache-Control", value: "private, no-store" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];
    return [
      "/api/:path*",
      "/mcp/:path*",
      "/socket.io/:path*",
      "/:locale(en|ar)/:area(app|owner|auth)/:path*",
    ].map((source) => ({ source, headers }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
