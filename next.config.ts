import type { NextConfig } from "next";

/** PostHog's servers for the United States, where the site's project is kept. */
const POSTHOG = {
  events: "https://us.i.posthog.com",
  files: "https://us-assets.i.posthog.com",
};

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Unit artwork is small at source, so it is re-encoded above the default 75.
    qualities: [75, 90],
  },
  // What the browser sends to `/relay` goes on to PostHog. See `lib/analytics.ts`.
  rewrites: async () => [
    {
      source: "/relay/static/:path*",
      destination: `${POSTHOG.files}/static/:path*`,
    },
    {
      source: "/relay/array/:path*",
      destination: `${POSTHOG.files}/array/:path*`,
    },
    { source: "/relay/:path*", destination: `${POSTHOG.events}/:path*` },
  ],
  // PostHog's addresses end in a slash, which Next.js would redirect away.
  skipTrailingSlashRedirect: true,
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
