import "server-only";

import { randomUUID } from "node:crypto";

import { sql } from "drizzle-orm";

import type { Limit } from "../strategy-rules.ts";
import type { Database } from "./db/index.ts";
import { rateLimits } from "./db/schema.ts";

/**
 * Counts one more action under a key, and answers whether it is still
 * within the limit. The sign-in library limits by address, which one player
 * can change; this counts by the account, which they cannot.
 *
 * The count is kept in the library's own table, under keys that begin with
 * `site|`, where the library's begin with an address. A window opens with
 * its first action, which `last_request` holds for these keys, and closes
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
