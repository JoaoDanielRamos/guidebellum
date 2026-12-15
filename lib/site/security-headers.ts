/**
 * The headers every answer of the site carries, to tell a browser what a
 * page may do and where it may be shown.
 *
 * The policy names the site itself as the only place scripts, styles,
 * pictures, fonts and requests may come from or go to, and forbids showing
 * the site inside another one, which is how a click is stolen. It does not
 * go as far as refusing inline scripts: that takes a new mark on every
 * answer, and the pages here are built once and kept. The framework's own
 * inline scripts are why `'unsafe-inline'` stays.
 */

import { POSTHOG } from "./analytics-hosts.ts";

type Where = {
  /**
   * While the site is worked on, the framework's tools build code from text,
   * and analytics goes to PostHog itself. See `analytics-hosts.ts`.
   */
  development?: boolean;
  /** A test copy on the host, which adds its own toolbar to the page. */
  preview?: boolean;
};

/** The host's toolbar, as its documentation lists what it loads. */
const TOOLBAR = {
  "script-src": ["https://vercel.live"],
  "style-src": ["https://vercel.live"],
  "img-src": ["https://vercel.live", "https://vercel.com"],
  "font-src": ["https://vercel.live", "https://assets.vercel.com"],
  "connect-src": ["https://vercel.live", "wss://ws-us3.pusher.com"],
  "frame-src": ["https://vercel.live"],
};

function policy({ development = false, preview = false }: Where): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(development ? ["'unsafe-eval'", POSTHOG.files] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:"],
    "font-src": ["'self'"],
    "connect-src": [
      "'self'",
      ...(development ? [POSTHOG.events, POSTHOG.files] : []),
    ],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  if (preview) {
    for (const [name, sources] of Object.entries(TOOLBAR)) {
      directives[name] = [
        ...directives[name].filter((source) => source !== "'none'"),
        ...sources,
      ];
    }
  }

  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

/**
 * The headers for a deployment. HSTS is not among them: the host sends it
 * already.
 */
export function securityHeaders(
  where: Where = {},
): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: policy(where) },
    // For browsers that do not read `frame-ancestors`.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
  ];
}
