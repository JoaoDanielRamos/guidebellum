import "server-only";

import { randomUUID } from "node:crypto";

import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint, getSessionFromCtx } from "better-auth/api";
import { expireCookie, setSessionCookie } from "better-auth/cookies";

import {
  isRecentSignIn,
  mayAutoLink,
  placeholderEmail,
  safeNext,
  withNext,
  withVia,
} from "../account-rules.ts";
import {
  STEAM_LOGIN,
  checkReturn,
  isValidReply,
  steamSignInUrl,
  verificationBody,
} from "../steam-openid.ts";

const STEAM = "steam";

/** How long a player has to say yes on Steam and come back. */
const TRIP_SECONDS = 10 * 60;

/**
 * How old a return may be, and how long its nonce is remembered. The two are
 * one number on purpose: a return too old to be remembered is too old to be
 * taken.
 */
const NONCE_SECONDS = 5 * 60;

type Options = {
  /** Asks Steam whether it wrote a return. The tests answer for Steam. */
  ask?: (body: URLSearchParams) => Promise<string>;
  /** The time, in milliseconds. The tests set it. */
  now?: () => number;
};

/** What the browser carries to Steam and back, signed so it cannot be made up. */
type Trip = {
  state: string;
  /** Where the player was going. */
  next: string;
  /** The account that asked to have Steam connected, when one did. */
  link: string | null;
};

async function askSteam(body: URLSearchParams): Promise<string> {
  const reply = await fetch(STEAM_LOGIN, {
    method: "POST",
    body,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!reply.ok) throw new Error(`Steam answered ${reply.status}`);
  return reply.text();
}

function readTrip(value: string | false | null | undefined): Trip | undefined {
  if (!value) return undefined;

  try {
    const trip: unknown = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8"),
    );
    if (
      trip &&
      typeof trip === "object" &&
      "state" in trip &&
      typeof trip.state === "string" &&
      "next" in trip &&
      typeof trip.next === "string" &&
      "link" in trip &&
      (trip.link === null || typeof trip.link === "string")
    ) {
      return { state: trip.state, next: trip.next, link: trip.link };
    }
  } catch {
    // Not a trip this site wrote.
  }
  return undefined;
}

/** When Steam made a nonce: it opens with the moment, in UTC. */
function nonceTime(nonce: string): number {
  return Date.parse(nonce.slice(0, 20));
}

/**
 * Signing in with Steam, and connecting Steam to an account. Steam speaks
 * OpenID 2.0, which the sign-in library has no part for, so this is the
 * site's own: two addresses under `/api/auth`, one to leave by and one to
 * come back to.
 *
 * A return is taken only when all of this holds: the browser carries the
 * signed note of a trip it started and the return is for that trip; its
 * fields hold up (`checkReturn`); it is a few minutes old at most and was not
 * taken before; and Steam, asked directly, says it wrote it.
 */
export function steam(options: Options = {}) {
  const ask = options.ask ?? askSteam;
  const now = options.now ?? Date.now;

  return {
    id: STEAM,

    endpoints: {
      steamSignIn: createAuthEndpoint(
        "/steam/sign-in",
        { method: "GET", requireRequest: true },
        async (ctx) => {
          const site = new URL(ctx.context.baseURL).origin;
          const asked = new URL(ctx.request.url).searchParams;
          const linking = asked.get("link") === "1";

          let link: string | null = null;
          if (linking) {
            const session = await getSessionFromCtx(ctx, {
              disableCookieCache: true,
            });
            if (!session) {
              throw ctx.redirect(
                new URL(withNext("/sign-in", "/account"), site).href,
              );
            }
            if (!mayAutoLink(session.user)) {
              throw ctx.redirect(
                new URL("/account?error=confirm_first", site).href,
              );
            }
            if (!isRecentSignIn(session.session.createdAt, now())) {
              throw ctx.redirect(
                new URL("/account?error=not_recent", site).href,
              );
            }
            link = session.user.id;
          }

          const trip: Trip = {
            state: randomUUID(),
            next: linking ? "/account" : safeNext(asked.get("next")),
            link,
          };

          const cookie = ctx.context.createAuthCookie("steam_trip", {
            maxAge: TRIP_SECONDS,
          });
          await ctx.setSignedCookie(
            cookie.name,
            Buffer.from(JSON.stringify(trip)).toString("base64url"),
            ctx.context.secret,
            cookie.attributes,
          );

          throw ctx.redirect(steamSignInUrl(site, trip.state));
        },
      ),

      steamCallback: createAuthEndpoint(
        "/steam/callback",
        { method: "GET", requireRequest: true },
        async (ctx) => {
          const site = new URL(ctx.context.baseURL).origin;
          const returned = new URL(ctx.request.url).searchParams;

          // A trip is good for one return, whatever comes of it.
          const cookie = ctx.context.createAuthCookie("steam_trip");
          const trip = readTrip(
            await ctx.getSignedCookie(cookie.name, ctx.context.secret),
          );
          expireCookie(ctx, cookie);

          const refuse = (code: string, reason: string): never => {
            ctx.context.logger.warn(`Steam sign-in refused: ${reason}`);

            const back = new URL(
              trip?.link ? "/account" : withNext("/sign-in", trip?.next ?? "/"),
              site,
            );
            back.searchParams.set("error", code);
            throw ctx.redirect(back.href);
          };

          if (!trip) return refuse("steam_failed", "no trip in this browser");
          if (returned.get("state") !== trip.state) {
            return refuse("steam_failed", "the return is for another trip");
          }

          const checked = checkReturn(returned, site);
          if (!checked.ok) {
            return refuse(
              returned.get("openid.mode") === "cancel"
                ? "steam_cancelled"
                : "steam_failed",
              checked.reason,
            );
          }
          const { steamId, nonce } = checked;

          const age = now() - nonceTime(nonce);
          if (!(Math.abs(age) <= NONCE_SECONDS * 1000)) {
            return refuse("steam_failed", "the return is not of this moment");
          }

          const fresh =
            await ctx.context.internalAdapter.reserveVerificationValue({
              identifier: `steam-nonce:${nonce}`,
              value: "taken",
              expiresAt: new Date(now() + NONCE_SECONDS * 1000),
            });
          if (!fresh)
            return refuse("steam_failed", "the return was used before");

          let reply: string;
          try {
            reply = await ask(verificationBody(returned));
          } catch {
            return refuse("steam_unreachable", "Steam did not answer");
          }
          if (!isValidReply(reply)) {
            return refuse("steam_failed", "Steam does not stand behind it");
          }

          const owner = await ctx.context.internalAdapter.findAccountOwnerByKey(
            {
              providerId: STEAM,
              accountId: steamId,
            },
          );
          if (owner?.kind === "orphaned") {
            return refuse("steam_failed", "the Steam account has no player");
          }

          if (trip.link) {
            const session = await getSessionFromCtx(ctx, {
              disableCookieCache: true,
            });
            if (session?.user.id !== trip.link) {
              return refuse("steam_failed", "the player who asked is gone");
            }
            if (!mayAutoLink(session.user)) {
              return refuse("confirm_first", "the account is unconfirmed");
            }
            if (!isRecentSignIn(session.session.createdAt, now())) {
              return refuse("not_recent", "the sign-in is not recent");
            }

            if (owner && owner.user.id !== trip.link) {
              return refuse("steam_taken", "Steam account of another player");
            }

            if (!owner) {
              const held = await ctx.context.internalAdapter.findAccounts(
                trip.link,
              );
              if (held.some((account) => account.providerId === STEAM)) {
                return refuse("steam_already", "a Steam account is connected");
              }

              const linked = await ctx.context.internalAdapter.linkAccount({
                userId: trip.link,
                providerId: STEAM,
                accountId: steamId,
              });
              if (!linked) {
                return refuse("steam_failed", "Steam could not be connected");
              }
            }

            const done = new URL("/account", site);
            done.searchParams.set("connected", STEAM);
            throw ctx.redirect(done.href);
          }

          let user = owner?.user;
          if (!user) {
            try {
              // Steam gives no email and no name. The address is a stand-in
              // nothing is ever sent to, and there is nothing to confirm.
              const made = await ctx.context.internalAdapter.createOAuthUser(
                {
                  email: placeholderEmail(steamId),
                  emailVerified: true,
                  name: "",
                },
                { providerId: STEAM, accountId: steamId },
              );
              user = made.user;
            } catch {
              return refuse("steam_failed", "the account could not be made");
            }
          }

          const session = await ctx.context.internalAdapter.createSession(
            user.id,
          );
          if (!session) {
            return refuse("steam_failed", "the session could not be started");
          }
          await setSessionCookie(ctx, { session, user });

          // A player without a username picks one before going on. The
          // address says the sign-in came through Steam, to be counted.
          const named = "username" in user && Boolean(user.username);
          const onward = named ? trip.next : withNext("/welcome", trip.next);
          throw ctx.redirect(new URL(withVia(onward, STEAM), site).href);
        },
      ),
    },

    rateLimit: [
      {
        pathMatcher: (path) => path.startsWith("/steam/"),
        window: 60,
        max: 10,
      },
    ],
  } satisfies BetterAuthPlugin;
}
