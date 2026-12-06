import type { NextConfig } from "next";

/**
 * The date the site was built. It is ONLY the first-paint fallback for server-rendered HTML.
 * As soon as the page loads in a browser, every date calculation switches to the visitor's
 * own current date (see src/lib/reference-date.tsx).
 */
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_DATE: BUILD_DATE },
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
};

export default nextConfig;
