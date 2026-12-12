import type { NextConfig } from "next";
import { BROWSER, DISGUISED } from "./lib/link-previewers";
import { securityHeaders } from "./lib/security-headers";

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
    // Pictures are resized when the site is built, by `scripts/pictures.mjs`,
    // and sent as plain files. The host's free plan resizes only so many
    // pictures a month, and once those are used up a picture it has not
    // resized before does not load at all.
    loader: "custom",
    loaderFile: "./lib/picture-loader.ts",
    // Every copy is made at one quality. This only lets the pictures that
    // ask for 90 go on asking.
    qualities: [75, 90],
  },
  headers: async () => [
    {
      source: "/:path*",
      headers: securityHeaders({
        development: process.env.NODE_ENV === "development",
        preview: process.env.VERCEL_ENV === "preview",
      }),
    },
    {
      // A copy's address ends in the version of the pictures, so a changed
      // picture has a new one. Without this a browser asks for every picture
      // again on every page, and the host's free plan counts each asking.
      source: "/_pictures/:path*",
      headers: [
        { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
      ],
    },
  ],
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
