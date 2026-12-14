import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The CRM is fully dynamic and authenticated, so we use the classic
  // request-time rendering model instead of Cache Components.
  cacheComponents: false,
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
