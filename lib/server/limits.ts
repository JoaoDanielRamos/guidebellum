import "server-only";

import { randomUUID } from "node:crypto";

import { sql } from "drizzle-orm";

import type { Database } from "./db/index.ts";
import { rateLimits } from "./db/schema.ts";

/** How many times one player may do something within a stretch of time. */
type Limit = { windowMs: number; max: number };

/**
 * What the site counts for each player, and how much of it they may do. Each
 * count goes with the account when it is deleted.
 */
export const LIMITS = {
  /** Votes: more than a page of strategies, less than a script. */
  vote: { windowMs: 60_000, max: 30 },
  /** Changes to a player's own strategies, deleting included. */
  edit: { windowMs: 60_000, max: 30 },
  /**
   * Saves of a player's socials. Each one that changes them has every page
   * of the player's strategies made anew, and a person saves them seldom.
   */
  socials: { windowMs: 60 * 60_000, max: 10 },
} satisfies Record<string, Limit>;

export type Limited = keyof typeof LIMITS;

/**
 * The key one player's count of one kind of action is kept under. It begins
 * with `site|`, where the sign-in library's own keys begin with an address,
 * so the two never meet.
 */
export function limitKey(kind: Limited, userId: string) {
  return `site|${kind}|${userId}`;
}

/**
 * Counts one more action under a key, and answers whether it is still
 * within the limit. The sign-in library limits by address, which one player
 * can change; this counts by the account, which they cannot.
 *
 * The count is kept in the library's own table. A window opens with its
 * first action, which `last_request` holds for these keys, and closes
 * after `windowMs`. It is one statement, so actions that come at the same
 * moment are each counted.
 */
export async function withinLimit(
  database: Database,
  key: string,
  limit: Limit,
  now = Date.now(),
): Promise<boolean> {
  const over = sql`${rateLimits.lastRequest} <= ${now - limit.windowMs}`;

  const [counted] = await database
    .insert(rateLimits)
    .values({ id: randomUUID(), key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${over} then 1 else ${rateLimits.count} + 1 end`,
        lastRequest: sql`case when ${over} then ${now} else ${rateLimits.lastRequest} end`,
      },
    })
    .returning({ count: rateLimits.count });

  return counted.count <= limit.max;
}

/**
 * Counts one more action of a player's, and answers whether they may take
 * it. What is counted under one kind says nothing of another.
 */
export function mayAct(
  database: Database,
  kind: Limited,
  userId: string,
): Promise<boolean> {
  return withinLimit(database, limitKey(kind, userId), LIMITS[kind]);
}
