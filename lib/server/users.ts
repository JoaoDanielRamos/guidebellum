import "server-only";

import { sql } from "drizzle-orm";

import {
  USERNAME_HOLD_DAYS,
  usernameAsKept,
  usernameProblem,
} from "../accounts/rules.ts";
import type { Database } from "./db/index.ts";
import { told } from "./db/told.ts";
import { LIMITS, limitKey, type Limited } from "./limits.ts";
import { countScore } from "./votes.ts";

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

/**
 * The strategies whose kept pages showed an account that is gone: the account
 * itself, a vote or a strategy of its.
 */
export function staleAfter(removed: RemovedUser): string[] {
  return [...removed.strategyIds, ...removed.repairedIds, ...removed.copyIds];
}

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

    // How fast they voted and edited is counted under their id, in a table
    // that knows nothing of accounts, so nothing else would take it away.
    const kinds = Object.keys(LIMITS) as Limited[];
    const keys = kinds.map((kind) => sql`${limitKey(kind, userId)}`);
    await tx.execute(sql`
      delete from rate_limits where key in (${sql.join(keys, sql`, `)})
    `);

    // The same count a vote makes, for each strategy that lost one. The row
    // is held first, as a vote holds it, so that the count that follows sees
    // every vote written by whoever held the row before.
    for (const { id } of voted) {
      await tx.execute(sql`
        select 1 from strategies where id = ${id} for update
      `);
      await countScore(tx, id);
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
 * would do as a username here and nobody has it.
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

/** Whether the database refused a name because another player has it. */
function isTaken(error: unknown): boolean {
  return (
    errorCode(error) === NOT_THE_ONLY_ONE ||
    (error instanceof Error && errorCode(error.cause) === NOT_THE_ONLY_ONE)
  );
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
    if (isTaken(error)) return "taken";
    throw error;
  }
}

/**
 * A player as their own page shows them. Nothing here says more than that
 * page does: no email, no account id.
 */
export type Player = {
  /** The username as its owner typed it. */
  displayUsername: string;
  verified: boolean;
  /** When the account was made. */
  joinedAt: string;
  /** How many of their strategies can be seen. */
  count: number;
  /** What the scores of those add up to. */
  total: number;
};

/**
 * A player as their page shows them, by a username in whatever capitals, or
 * nothing where nobody has that name. The count and the sum leave out the
 * strategies that are hidden, as the list under them does.
 */
export async function getPlayer(
  database: Database,
  username: string,
): Promise<Player | null> {
  // What cannot be a username is nobody's, and the database is not asked.
  const kept = usernameAsKept(username);
  if (!kept) return null;

  const [found] = await database.execute<{
    display_username: string | null;
    username: string;
    verified: boolean;
    joined_at: string;
    count: number;
    total: number;
  }>(sql`
    select u.username, u.display_username,
           u.verified_at is not null as verified,
           ${told(sql`u.created_at`)} as joined_at,
           count(s.id)::int as count,
           coalesce(sum(s.score), 0)::int as total
    from users u
    left join strategies s on s.author_id = u.id and s.hidden_at is null
    where u.username = ${kept}
    group by u.id
  `);
  if (!found) return null;

  return {
    displayUsername: found.display_username ?? found.username,
    verified: found.verified,
    joinedAt: found.joined_at,
    count: found.count,
    total: found.total,
  };
}

/** A player as the site's owner finds them on the Admin page. No email. */
export type FoundPlayer = {
  /** For the server, to tell the owner's own account by. It goes to no page. */
  id: string;
  /** In lowercase. */
  username: string;
  /** As the player typed it. */
  displayUsername: string;
  verified: boolean;
  joinedAt: string;
  /** How many strategies they have, hidden ones included. */
  strategies: number;
  /** How many of those are hidden. */
  hidden: number;
  /** What the scores of the ones that can be seen add up to. */
  score: number;
  /** How the account is signed in to, as the sign-ins are kept. */
  ways: string[];
};

/**
 * A player by their username, in whatever capitals, for the site's owner.
 * Nothing where nobody has that name.
 */
export async function findPlayer(
  database: Database,
  username: string,
): Promise<FoundPlayer | null> {
  const kept = usernameAsKept(username);
  if (!kept) return null;

  const [found] = await database.execute<{
    id: string;
    username: string;
    display_username: string | null;
    verified: boolean;
    joined_at: string;
    strategies: number;
    hidden: number;
    score: number;
    ways: string[];
  }>(sql`
    select u.id, u.username, u.display_username,
           u.verified_at is not null as verified,
           ${told(sql`u.created_at`)} as joined_at,
           (select count(*)::int from strategies s where s.author_id = u.id)
             as strategies,
           (select count(*)::int from strategies s
            where s.author_id = u.id and s.hidden_at is not null) as hidden,
           (select coalesce(sum(s.score), 0)::int from strategies s
            where s.author_id = u.id and s.hidden_at is null) as score,
           array(select a.provider_id from accounts a
                 where a.user_id = u.id order by a.provider_id) as ways
    from users u
    where u.username = ${kept}
  `);
  if (!found) return null;

  return {
    id: found.id,
    username: found.username,
    displayUsername: found.display_username ?? found.username,
    verified: found.verified,
    joinedAt: found.joined_at,
    strategies: found.strategies,
    hidden: found.hidden,
    score: found.score,
    ways: found.ways,
  };
}

/** A player who has the Verified badge, as the Admin page lists them. */
export type VerifiedPlayer = {
  username: string;
  displayUsername: string;
  /** When the badge was given. */
  verifiedAt: string;
  /** How many of their strategies can be seen. */
  strategies: number;
};

/** Everyone who has the Verified badge, whoever got it last first. */
export async function verifiedPlayers(
  database: Database,
): Promise<VerifiedPlayer[]> {
  const found = await database.execute<{
    username: string;
    display_username: string | null;
    verified_at: string;
    strategies: number;
  }>(sql`
    select u.username, u.display_username,
           ${told(sql`u.verified_at`)} as verified_at,
           (select count(*)::int from strategies s
            where s.author_id = u.id and s.hidden_at is null) as strategies
    from users u
    where u.verified_at is not null and u.username is not null
    order by u.verified_at desc, u.username
  `);

  return found.map((row) => ({
    username: row.username,
    displayUsername: row.display_username ?? row.username,
    verifiedAt: row.verified_at,
    strategies: row.strategies,
  }));
}

/** A player by the name they typed, and every strategy of theirs. */
export type PlayerPages = { name: string; strategyIds: string[] };

/**
 * Every strategy of a player, hidden ones too: the pages that show the
 * player, and so are out of date once something about the player changes.
 * Nothing where nobody has that name.
 */
export async function strategiesOf(
  database: Pick<Database, "execute">,
  username: string,
): Promise<PlayerPages | undefined> {
  const kept = usernameAsKept(username);
  if (!kept) return undefined;

  const [player] = await database.execute<{ id: string; name: string }>(sql`
    select id, coalesce(display_username, username) as name
    from users where username = ${kept}
  `);
  if (!player) return undefined;

  const own = await database.execute<{ id: string }>(sql`
    select id from strategies where author_id = ${player.id} order by id
  `);

  return { name: player.name, strategyIds: ids(own) };
}

/** How a change of username went. */
export type Renamed =
  | { renamed: PlayerPages }
  | { refused: "taken" | "same" | "verified" | "unnamed" }
  | { refused: "held"; until: string };

/**
 * The moment a username may be changed: so many days after it was picked,
 * which is when the account was made or the name was last changed.
 */
const HELD_UNTIL = sql.raw(
  `(coalesce(username_changed_at, created_at) + interval '${USERNAME_HOLD_DAYS} days')`,
);

/**
 * Gives a player another username in place of the one they have, and names
 * the strategies whose kept pages show the old one. The name they leave is
 * free for anyone from then on. It is refused while the name is under 15
 * days old, for a player with the Verified badge, whose name the badge
 * vouches for, and for a name another player has. Two changes asked at once
 * are told apart by the database.
 */
export async function renameUser(
  database: Database,
  userId: string,
  name: string,
): Promise<Renamed> {
  try {
    return await database.transaction(async (tx) => {
      const [player] = await tx.execute<{
        username: string | null;
        shown: string | null;
        verified: boolean;
        held: boolean;
        until: string;
      }>(sql`
        select username, coalesce(display_username, username) as shown,
               verified_at is not null as verified,
               ${HELD_UNTIL} > now() as held,
               ${told(HELD_UNTIL)} as until
        from users where id = ${userId}
        for update
      `);
      if (!player?.username) return { refused: "unnamed" };
      if (player.verified) return { refused: "verified" };
      if (player.held) return { refused: "held", until: player.until };
      if (player.shown === name) return { refused: "same" };

      await tx.execute(sql`
        update users
        set username = ${name.toLowerCase()},
            display_username = ${name},
            name = ${name},
            username_changed_at = now(),
            updated_at = now()
        where id = ${userId}
      `);

      const pages = await strategiesOf(tx, name);
      return { renamed: pages ?? { name, strategyIds: [] } };
    });
  } catch (error) {
    if (isTaken(error)) return { refused: "taken" };
    throw error;
  }
}

/**
 * Gives a player the Verified badge, or takes it away, and names the
 * strategies that show it. A badge given twice keeps its first day. Nothing
 * where nobody has that name.
 */
export function setBadge(
  database: Database,
  username: string,
  on: boolean,
): Promise<PlayerPages | undefined> {
  return database.transaction(async (tx) => {
    const kept = usernameAsKept(username);
    if (!kept) return undefined;

    await tx.execute(
      on
        ? sql`
            update users set verified_at = coalesce(verified_at, now())
            where username = ${kept}
          `
        : sql`update users set verified_at = null where username = ${kept}`,
    );

    return strategiesOf(tx, kept);
  });
}
