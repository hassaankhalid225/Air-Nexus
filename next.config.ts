import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every app page reads the session cookie, so we opt out of cached components.
  cacheComponents: false,
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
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
