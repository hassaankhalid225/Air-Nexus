import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every app page reads the session cookie, so we opt out of cached components.
  cacheComponents: false,
  experimental: {
    // Photos are capped at 3 MB per upload in the app; the extra 1 MB covers form fields and multipart overhead
    // while staying under Vercel's 4.5 MB request limit.
    serverActions: { bodySizeLimit: "4mb" },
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
