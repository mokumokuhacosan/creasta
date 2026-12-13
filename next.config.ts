import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: isDevelopment
    ? {
      serverActions: {
        allowedOrigins: ["localhost:3000"],
      },
    }
    : undefined,
  allowedDevOrigins: isDevelopment ? ["*.jpe1.devtunnels.ms"] : undefined,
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
