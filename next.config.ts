import type { NextConfig } from "next";

/**
 * API origin for images served by the backend under `/media` (research R5). Read at build/start
 * time from the same variables the API client uses.
 */
const apiUrl = new URL(
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1",
);
const apiIsLocal = ["localhost", "127.0.0.1", "[::1]"].includes(apiUrl.hostname);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  /** Catalog reads are reused for up to 60 s (FR-017, research R4). */
  cacheLife: {
    catalog: { stale: 60, revalidate: 60, expire: 3600 },
  },
  images: {
    remotePatterns: [new URL(`${apiUrl.origin}/media/**`)],
    // Next 16 refuses to optimize images from local IPs; allow it only for a local development API.
    dangerouslyAllowLocalIP: apiIsLocal,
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
