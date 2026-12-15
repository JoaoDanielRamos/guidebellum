import { headers } from "next/headers";

/**
 * The visitor's country, as two letters. Vercel works it out from the request
 * before the request reaches the site, and it is empty anywhere else. PostHog
 * looks no country up for a visit it counts without cookies, so the page asks
 * here and passes the answer on. See `lib/site/analytics.ts`.
 */
export async function GET() {
  const country = (await headers()).get("x-vercel-ip-country");

  return Response.json(
    { country },
    // One visitor's answer must never be handed to the next.
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
