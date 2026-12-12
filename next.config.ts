import type { NextConfig } from "next";
import { BROWSER, DISGUISED } from "./lib/link-previewers";

/** PostHog's servers for the United States, where the site's project is kept. */
const POSTHOG = {
  events: "https://us.i.posthog.com",
  files: "https://us-assets.i.posthog.com",
};

/**
 * What the pictures of a board read from disk as they are drawn. The build
 * cannot see it, so the files are named for it to send along.
 */
const PICTURE_FILES = [
  "app/fonts/*.ttf",
  "app/icon.svg",
  "public/units/square/*.png",
  "public/buildings/*.png",
  "public/site/command-center.png",
  "public/site/research-center.png",
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Unit artwork is small at source, so it is re-encoded above the default 75.
    qualities: [75, 90],
  },
  rewrites: async () => [
    // A board's address is `/board/` and its layout's code. An app that
    // fetches it to preview the link is sent the board's card, and a browser
    // the one board page. See `lib/link-previewers.ts`.
    {
      source: "/board/:code",
      missing: [{ type: "header", key: "user-agent", value: BROWSER }],
      destination: "/board-card/:code",
    },
    {
      source: "/board/:code",
      has: [{ type: "header", key: "user-agent", value: DISGUISED }],
      destination: "/board-card/:code",
    },
    { source: "/board/:layout+", destination: "/board" },
    // A player's address is `/players/` and their username. All of them are
    // the one player page, which reads the name in the browser: a page for
    // each name would be stored once for every address anyone opens.
    { source: "/players/:username", destination: "/players" },
    // What the browser sends to `/relay` goes on to PostHog. See `lib/analytics.ts`.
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
  // The picture of a shared board, and the small one a strategy has in a
  // list.
  outputFileTracingIncludes: {
    "/board-picture/**": PICTURE_FILES,
    "/board-thumb/**": PICTURE_FILES,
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
