/**
 * Where the browser sends what the site counts.
 *
 * On the host it is the site's own address, `/relay`, which `vercel.json`
 * passes on to PostHog without the visitor's cookies. Sent straight to
 * PostHog, a good share of the events would be dropped on the way by browser
 * extensions.
 *
 * Nothing passes them on while the site is worked on, so there the browser
 * talks to PostHog itself. That is another site, so no cookie goes with it,
 * and what an extension drops on one machine is no loss.
 */

/** PostHog's servers for the United States, where the site's project is kept. */
export const POSTHOG = {
  events: "https://us.i.posthog.com",
  files: "https://us-assets.i.posthog.com",
};

export function analyticsHost({ development }: { development: boolean }) {
  return development ? POSTHOG.events : "/relay";
}
