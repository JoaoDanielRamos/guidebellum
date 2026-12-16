import "server-only";

import { sql } from "drizzle-orm";

import type { Vote } from "../strategies/rules.ts";
import type { Database } from "./db/index.ts";
import type { Handle } from "./db/new-row.ts";

/** How a player stands to a strategy they voted on, or that is their own. */
export type OwnVote = 1 | -1 | "own";

/**
 * Counts a strategy's score from its votes and stores it, or answers with
 * nothing where the strategy is gone. Whoever asks holds its row before.
 */
export async function countScore(
  handle: Handle,
  strategyId: string,
): Promise<number | null> {
  const [counted] = await handle.execute<{ score: number }>(sql`
    update strategies
    set score = coalesce(
      (select sum(value) from votes where strategy_id = ${strategyId}), 0
    )
    where id = ${strategyId}
    returning score
  `);

  return counted?.score ?? null;
}

/**
 * Casts a player's vote on a strategy: up, down, or taken back with 0. It
 * answers with the strategy's new score, or with nothing when there is no
 * vote to take: the strategy is hidden, not there or the player's own, or
 * the player is gone.
 *
 * The score is the sum of the votes, counted here and nowhere else, all in
 * one transaction. The strategy's row is held from before the vote is
 * written until the count is stored, so of two votes at the same moment the
 * second waits and counts the first. The player's row is held first, as
 * deleting an account holds it first, so the two never wait on each other.
 */
export function castVote(
  database: Database,
  strategyId: string,
  userId: string,
  value: Vote,
): Promise<number | null> {
  return database.transaction(async (tx) => {
    const [voter] = await tx.execute(sql`
      select 1 from users where id = ${userId} for key share
    `);
    if (!voter) return null;

    const [open] = await tx.execute(sql`
      select 1 from strategies
      where id = ${strategyId}
        and hidden_at is null
        and author_id <> ${userId}
      for update
    `);
    if (!open) return null;

    if (value === 0) {
      await tx.execute(sql`
        delete from votes
        where strategy_id = ${strategyId} and user_id = ${userId}
      `);
    } else {
      await tx.execute(sql`
        insert into votes (strategy_id, user_id, value)
        values (${strategyId}, ${userId}, ${value})
        on conflict (strategy_id, user_id) do update
          set value = excluded.value, updated_at = now()
          where votes.value <> excluded.value
      `);
    }

    return countScore(tx, strategyId);
  });
}

/**
 * How a player stands to each of these strategies, by its id: the vote they
 * cast on it, or that it is their own. One they have nothing to do with is
 * left out, and so is one that is hidden or not there.
 */
export async function votesOf(
  database: Database,
  userId: string,
  ids: string[],
): Promise<Record<string, OwnVote>> {
  if (ids.length === 0) return {};

  const found = await database.execute<{
    id: string;
    own: boolean;
    value: number | null;
  }>(sql`
    select s.id, s.author_id = ${userId} as own, v.value
    from strategies s
    left join votes v on v.strategy_id = s.id and v.user_id = ${userId}
    where s.id in ${ids}
      and s.hidden_at is null
      and (s.author_id = ${userId} or v.value is not null)
  `);

  return Object.fromEntries(
    found.map(({ id, own, value }): [string, OwnVote] => [
      id,
      own ? "own" : value === 1 ? 1 : -1,
    ]),
  );
}
