import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import type { Service } from "../account-rules.ts";
import { auth } from "./auth.ts";
import { db } from "./db/index.ts";
import { accounts } from "./db/schema.ts";

/** The signed-in player, as the site's own code sees them. */
export type SessionUser = {
  id: string;
  /** In lowercase. Empty until the player picks one. */
  username: string | null;
  /** As the player typed it. */
  displayUsername: string | null;
  /** The player's own. It goes to no page but theirs. */
  email: string;
  emailVerified: boolean;
  /** Whether the account has the Verified badge. */
  verified: boolean;
  hasSteam: boolean;
  /** Each way the account can be signed in to, and whether it has it. */
  ways: Record<Service | "password", boolean>;
  /** When the username was last changed, if it ever was. */
  usernameChangedAt: Date | null;
  /** When the account was made. */
  joinedAt: Date;
  /** When this sign-in was made. */
  sessionCreatedAt: Date;
};

/**
 * Who is asking, or nobody. It reads the request, so it cannot be
 * prerendered. It asks the database every time and never trusts the copy of
 * the session kept in a cookie, so a session that was ended elsewhere, by a
 * password reset say, stops working here at once.
 */
export async function currentUser(): Promise<SessionUser | null> {
  const found = await auth().api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  if (!found) return null;

  const { user, session } = found;
  const held = await db
    .select({ providerId: accounts.providerId })
    .from(accounts)
    .where(eq(accounts.userId, user.id));
  const has = (provider: string) =>
    held.some(({ providerId }) => providerId === provider);

  return {
    id: user.id,
    username: user.username ?? null,
    displayUsername: user.displayUsername ?? null,
    email: user.email,
    emailVerified: user.emailVerified,
    verified: user.verifiedAt != null,
    hasSteam: has("steam"),
    ways: {
      password: has("credential"),
      discord: has("discord"),
      google: has("google"),
      steam: has("steam"),
    },
    usernameChangedAt: user.usernameChangedAt ?? null,
    joinedAt: user.createdAt,
    sessionCreatedAt: session.createdAt,
  };
}
