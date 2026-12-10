import "server-only";

import { sql } from "drizzle-orm";

import { usernameProblem } from "../account-rules.ts";
import type { Database } from "./db/index.ts";

export type RemovedUser = {
  /** The name the account had, as its owner typed it. */
  username: string;
  /** The strategies that went with it. */
  strategyIds: string[];
  /** Other players' strategies it had voted on, whose score was put right. */
  repairedIds: string[];
  /** Other players' copies of its strategies, which now stand on their own. */
  copyIds: string[];
};

const ids = (rows: Iterable<{ id: string }>) =>
  Array.from(rows, ({ id }) => id);

/**
 * Deletes an account, for a player leaving and for the site's owner removing
 * one. The sign-ins, strategies and votes go with the row. A vote is counted
 * in its strategy's score, so every strategy of someone else's that the
 * account voted on is counted again, all in one transaction. It answers with
 * the strategies whose kept pages are now out of date, or with nothing when
 * there is no such account.
 */
export function removeUser(
  database: Database,
  userId: string,
): Promise<RemovedUser | undefined> {
  return database.transaction(async (tx) => {
    const [user] = await tx.execute<{ name: string | null }>(sql`
      select coalesce(display_username, username) as name
      from users where id = ${userId}
      for update
    `);
    if (!user) return undefined;

    const own = await tx.execute<{ id: string }>(sql`
      select id from strategies where author_id = ${userId} order by id
    `);
    const voted = await tx.execute<{ id: string }>(sql`
      select s.id from votes v
      join strategies s on s.id = v.strategy_id
      where v.user_id = ${userId} and s.author_id <> ${userId}
      order by s.id
    `);
    const copies = await tx.execute<{ id: string }>(sql`
      select c.id from strategies c
      join strategies s on s.id = c.based_on_id
      where s.author_id = ${userId} and c.author_id <> ${userId}
      order by c.id
    `);

    await tx.execute(sql`delete from users where id = ${userId}`);

    // The same count a vote makes, for each strategy that lost one.
    for (const { id } of voted) {
      await tx.execute(sql`
        update strategies
        set score = coalesce(
          (select sum(value) from votes where strategy_id = ${id}), 0
        )
        where id = ${id}
      `);
    }

    return {
      username: user.name ?? "",
      strategyIds: ids(own),
      repairedIds: ids(voted),
      copyIds: ids(copies),
    };
  });
}

/** How many strategies a player has, hidden ones included. */
export async function strategyCount(
  database: Database,
  userId: string,
): Promise<number> {
  const [{ count }] = await database.execute<{ count: number }>(sql`
    select count(*)::int as count from strategies where author_id = ${userId}
  `);

  return count;
}

/**
 * The name a new player has at the service they signed in through, when it
 * would do as a username here and nobody has it. Steam gives none.
 */
export async function suggestedUsername(
  database: Database,
  userId: string,
): Promise<string | undefined> {
  const [row] = await database.execute<{ name: string | null }>(sql`
    select name from users where id = ${userId} and username is null
  `);
  const name = row?.name?.trim() ?? "";
  if (usernameProblem(name)) return undefined;

  const taken = await database.execute(sql`
    select 1 from users where username = ${name.toLowerCase()} limit 1
  `);
  return taken.length === 0 ? name : undefined;
}

/** What the database says when a value has to be the only one of its kind. */
const NOT_THE_ONLY_ONE = "23505";

function errorCode(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error
    ? error.code
    : undefined;
}

/**
 * Gives a player without a username the one they picked: in lowercase to be
 * found by, and as they typed it to be shown. Two players asking for one name
 * at once are told apart by the database, which holds each name once.
 */
export async function claimUsername(
  database: Database,
  userId: string,
  name: string,
): Promise<"set" | "taken" | "named"> {
  try {
    const rows = await database.execute(sql`
      update users
      set username = ${name.toLowerCase()},
          display_username = ${name},
          name = ${name},
          updated_at = now()
      where id = ${userId} and username is null
      returning id
    `);
    return rows.length > 0 ? "set" : "named";
  } catch (error) {
    const taken =
      errorCode(error) === NOT_THE_ONLY_ONE ||
      (error instanceof Error && errorCode(error.cause) === NOT_THE_ONLY_ONE);
    if (taken) return "taken";
    throw error;
  }
}
