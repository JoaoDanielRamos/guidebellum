import "server-only";

import { createHmac } from "node:crypto";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { after } from "next/server";

import {
  HINT_COOKIE,
  NOT_RECENT,
  PASSWORD_MIN,
  USERNAME,
  atPlaceholderDomain,
  isRecentSignIn,
  mayAutoLink,
  usernameProblem,
} from "../account-rules.ts";
import { SITE_URL } from "../site.ts";
import { db } from "./db/index.ts";
import * as schema from "./db/schema.ts";
import { confirmEmail, resetPassword, sendEmail } from "./email.ts";
import { env, serviceKeys } from "./env.ts";
import { passwordCheck } from "./password-check.ts";
import { steam } from "./steam-plugin.ts";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * The address this deployment is reached at. A preview has one stable
 * address per branch, which the host gives, so only local work and
 * production have to set theirs.
 */
export function siteAddress(): string {
  if (process.env.BETTER_AUTH_URL?.trim()) return env("BETTER_AUTH_URL");

  const branch = process.env.VERCEL_BRANCH_URL?.trim();
  if (process.env.VERCEL_ENV === "preview" && branch) {
    return `https://${branch}`;
  }

  return env("BETTER_AUTH_URL");
}

/**
 * What sessions are signed with. A preview with no secret of its own makes
 * one out of a secret the database's integration already keeps there, so a
 * preview needs nothing set by hand. Local work and production set theirs.
 */
function signingSecret(): string {
  if (process.env.BETTER_AUTH_SECRET?.trim()) return env("BETTER_AUTH_SECRET");

  const kept = process.env.SUPABASE_JWT_SECRET?.trim();
  if (process.env.VERCEL_ENV === "preview" && kept) {
    return createHmac("sha256", kept)
      .update("guidebellum sign-in secret")
      .digest("base64url");
  }

  return env("BETTER_AUTH_SECRET");
}

/** Every address a request to the sign-in endpoints may come from. */
function trustedOrigins(address: string): string[] {
  // A preview is also reached at an address of its own deployment.
  const deployment =
    process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL?.trim();

  return [
    ...new Set([
      SITE_URL,
      address,
      ...(deployment ? [`https://${deployment}`] : []),
    ]),
  ];
}

/**
 * Lets work finish after the answer has gone. An email is sent this way, so
 * how long an answer takes says nothing about whether an address has an
 * account.
 */
function later(work: Promise<unknown>) {
  try {
    after(() => work);
  } catch {
    // Outside a request there is no answer to wait for.
  }
}

/** What a player may not change through the library's own endpoint. */
const LOCKED = [
  "username",
  "displayUsername",
  "name",
  "email",
  "image",
  "verifiedAt",
  "usernameChangedAt",
];

/**
 * What a service hands over to act for the player there. The site only needs
 * to know who signed in, so none of it is kept. Google's would also carry
 * the player's name and picture.
 */
const NOT_KEPT = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
  scope: null,
};

const make = () => {
  const address = siteAddress();
  const secure = address.startsWith("https://");
  const discord = serviceKeys("discord");
  const google = serviceKeys("google");

  return betterAuth({
    appName: "Guidebellum",
    baseURL: address,
    secret: signingSecret(),
    trustedOrigins: trustedOrigins(address),

    database: drizzleAdapter(db, {
      provider: "pg",
      usePlural: true,
      schema,
      // An account is its row and its sign-in method, made together or not
      // at all.
      transaction: true,
    }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN,
      // A player may sign in before confirming. What needs a confirmed
      // email checks for it itself.
      requireEmailVerification: false,
      // Whoever resets the password is the only one left signed in.
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        later(
          sendEmail({ to: user.email, userId: user.id, ...resetPassword(url) }),
        );
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      expiresIn: DAY,
      sendVerificationEmail: async ({ user, url }) => {
        later(
          sendEmail({ to: user.email, userId: user.id, ...confirmEmail(url) }),
        );
      },
    },

    socialProviders: {
      ...(discord && {
        discord: {
          ...discord,
          // The name there is kept only until a username is picked here, to
          // suggest one. No picture is kept.
          mapProfileToUser: (profile) => ({
            image: undefined,
            emailVerified: profile.verified === true,
          }),
        },
      }),
      ...(google && {
        google: {
          ...google,
          mapProfileToUser: (profile) => ({
            image: undefined,
            emailVerified: profile.email_verified === true,
          }),
        },
      }),
    },

    account: {
      updateAccountOnSignIn: false,
      accountLinking: {
        enabled: true,
        // A sign-in through a service joins the account that has its email
        // only when the service has confirmed the email and the account has
        // too. No service is trusted beyond that: trusting one would let its
        // unconfirmed emails in.
        requireLocalEmailVerified: true,
        // A player connecting a service themselves may use another email
        // there. An account made with Steam has none at all.
        allowDifferentEmails: true,
        allowUnlinkingAll: false,
      },
    },

    databaseHooks: {
      account: {
        create: {
          before: async (account) => ({ data: { ...account, ...NOT_KEPT } }),
        },
        update: {
          before: async (account) => ({ data: { ...account, ...NOT_KEPT } }),
        },
      },
    },

    user: {
      additionalFields: {
        // The Verified badge. Only the owner's actions write it.
        verifiedAt: { type: "date", required: false, input: false },
        // When the username was last changed. Only the site's own change of
        // username writes it.
        usernameChangedAt: { type: "date", required: false, input: false },
      },

      // An email nobody has confirmed proves nothing about whose it is. Left
      // alone, someone could make an account with another person's email, or
      // add a way in to one, and still hold it after the owner of the email
      // took the account back with a new password.
      validateUserInfo: async ({ user, source }, ctx) => {
        if (source.method !== "oauth") return;

        // No account is made from an email its service has not confirmed,
        // nor from one of the addresses kept for Steam accounts.
        if (source.action === "create-user") {
          if (user.emailVerified !== true) {
            return { error: "email_not_confirmed_there" };
          }
          if (user.email && atPlaceholderDomain(user.email)) {
            return { error: "email_not_found" };
          }
        }

        // And none takes a new way in before its own email is confirmed.
        if (source.action === "link-account") {
          const local = user.id
            ? await ctx.context.internalAdapter.findUserById(user.id)
            : null;
          if (!local || !mayAutoLink(local)) {
            return { error: "email_not_confirmed" };
          }
        }
      },
    },

    session: {
      // Most requests read the session from a signed cookie and leave the
      // database alone.
      cookieCache: { enabled: true, maxAge: 5 * MINUTE },
    },

    rateLimit: {
      // The library counts only in production unless told to.
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/email": { window: MINUTE, max: 5 },
        "/sign-in/username": { window: MINUTE, max: 5 },
        "/sign-up/email": { window: HOUR, max: 5 },
        "/request-password-reset": { window: HOUR, max: 3 },
        "/send-verification-email": { window: HOUR, max: 3 },
        // Asked on every page a signed-in player opens. Counting it would
        // cost the write to the database that the cookie above saves.
        "/get-session": false,
      },
    },

    advanced: { backgroundTasks: { handler: later } },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const body: Record<string, unknown> = ctx.body ?? {};

        if (ctx.path === "/update-user") {
          if (LOCKED.some((field) => field in body)) {
            throw new APIError("BAD_REQUEST", {
              message: "That can't be changed here.",
            });
          }
        }

        // Connecting a service adds a way in, which asks for a recent
        // sign-in as taking one away does. Asked of the database, not of the
        // copy of the session kept in a cookie.
        if (ctx.path === "/link-social") {
          const session = await getSessionFromCtx(ctx, {
            disableCookieCache: true,
          });
          if (session && !isRecentSignIn(session.session.createdAt)) {
            throw new APIError("FORBIDDEN", {
              code: "SESSION_NOT_FRESH",
              message: NOT_RECENT,
            });
          }
        }

        if (ctx.path === "/sign-up/email") {
          if (typeof body.username !== "string") {
            throw new APIError("BAD_REQUEST", {
              message: "A username is needed.",
            });
          }

          // The addresses kept for Steam accounts are nobody's to sign up
          // with: one would take the place of the Steam account it names.
          if (
            typeof body.email === "string" &&
            atPlaceholderDomain(body.email)
          ) {
            throw new APIError("BAD_REQUEST", {
              message: "That email address can't be used here.",
            });
          }

          // The one name a player has is the username, as they typed it.
          // No picture is kept.
          body.name = body.username;
          body.displayUsername = body.username;
          delete body.image;
        }
      }),

      after: createAuthMiddleware(async (ctx) => {
        const hint = (value: string, maxAge: number) =>
          ctx.setCookie(HINT_COOKIE, value, {
            path: "/",
            sameSite: "lax",
            secure,
            httpOnly: false,
            maxAge,
          });

        // Set wherever a session starts or is renewed, so the hint lasts as
        // long as the session does.
        if (ctx.context.newSession) {
          hint("1", ctx.context.sessionConfig.expiresIn);
          return;
        }

        const signedOut =
          ctx.path === "/sign-out" ||
          (ctx.path === "/get-session" && ctx.context.returned === null);
        if (signedOut) hint("", 0);
      }),
    },

    plugins: [
      username({
        minUsernameLength: USERNAME.min,
        maxUsernameLength: USERNAME.max,
        usernameValidator: (name) => usernameProblem(name) === undefined,
      }),
      steam(),
      passwordCheck(),
      // Last, so that it sees every cookie the others set.
      nextCookies(),
    ],
  });
};

export type Auth = ReturnType<typeof make>;

let made: Auth | undefined;

/**
 * The sign-in library, set up for this site. It is made when first asked
 * for, so a missing setting stops a request and not the build.
 */
export const auth = (): Auth => (made ??= make());
