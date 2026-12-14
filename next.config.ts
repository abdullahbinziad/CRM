import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The CRM is fully dynamic and authenticated, so we use the classic
  // request-time rendering model instead of Cache Components.
  cacheComponents: false,
  serverExternalPackages: ["@react-pdf/renderer"],
  experimental: {
    // Brand logos are uploaded through a server action.
    serverActions: { bodySizeLimit: "2mb" },
  },
  // Maintenance plans became services in the catalog/billing refactor.
  async redirects() {
    return [
      { source: "/subscriptions", destination: "/services", permanent: true },
      { source: "/subscriptions/:path*", destination: "/services/:path*", permanent: true },
    ];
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

export default nextConfig;
