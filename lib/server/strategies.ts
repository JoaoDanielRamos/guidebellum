import "server-only";

import { sql, type SQL } from "drizzle-orm";

import { DAILY_CAP, newId } from "../strategy-rules.ts";
import type { Database } from "./db/index.ts";

/** A player as a page shows them beside a strategy. */
export type Author = {
  /** In lowercase, as it stands in the address of the player's page. */
  username: string;
  /** As the player typed it. */
  displayUsername: string;
  /** Whether the account has the Verified badge. */
  verified: boolean;
};

/**
 * A strategy as a list shows it. The thumbnail and the unit chips are worked
 * out from the code. Nothing here says more of its author than a page shows:
 * no email, no account id.
 */
export type StrategySummary = {
  id: string;
  title: string;
  author: Author;
  board: string;
  patch: string;
  score: number;
  createdAt: string;
  updatedAt: string;
  code: string;
};

/** A strategy as its own page shows it. */
export type StrategyPage = StrategySummary & {
  description: string | null;
  /** The strategy it was copied from, while that one is there to be seen. */
  basedOn: { id: string; title: string; author: Author } | null;
};

/** What a publish hands over, once its words and its board were checked. */
export type NewStrategy = {
  authorId: string;
  title: string;
  description: string | null;
  /** The board's code, which holds every pick of the strategy. */
  code: string;
  /** The board the code is laid out on. */
  board: string;
  /** The game update it is saved in. */
  patch: string;
  /** The strategy it is a copy of, when it is one. */
  basedOnId: string | null;
};

/** The database, or one transaction on it. */
type Handle = Pick<Database, "execute">;

/** How often an id is drawn again before the source of ids is given up on. */
const ID_TRIES = 5;

type AuthorRow = {
  username: string | null;
  display_username: string | null;
  verified: boolean;
};

/** The author out of a row that was read with the three columns of one. */
function authorOf(row: AuthorRow): Author {
  const username = row.username ?? "";

  return {
    username,
    displayUsername: row.display_username ?? username,
    verified: row.verified,
  };
}

async function recent(handle: Handle, authorId: string): Promise<number> {
  const [found] = await handle.execute<{ count: number }>(sql`
    select count(*)::int as count from strategies
    where author_id = ${authorId} and created_at > now() - interval '24 hours'
  `);
  return found?.count ?? 0;
}

/** How many strategies a player has published in the last 24 hours. */
export function countRecent(
  database: Database,
  authorId: string,
): Promise<number> {
  return recent(database, authorId);
}

/**
 * Stores a new strategy and answers with its id, or with nothing when its
 * author has reached the cap for a day. The author's publishes go one at a
 * time, so that two sent in the same moment cannot both slip in under the
 * cap. An id that is taken, once in a very long while, is drawn again.
 */
export function insertStrategy(
  database: Database,
  strategy: NewStrategy,
  {
    cap = DAILY_CAP,
    makeId = newId,
  }: { cap?: number; makeId?: () => string } = {},
): Promise<string | undefined> {
  return database.transaction(async (tx) => {
    await tx.execute(sql`
      select 1 from users where id = ${strategy.authorId} for update
    `);
    if ((await recent(tx, strategy.authorId)) >= cap) return undefined;

    for (let tries = 0; tries < ID_TRIES; tries += 1) {
      const id = makeId();
      const made = await tx.execute(sql`
        insert into strategies
          (id, author_id, title, description, code, board, patch, based_on_id)
        values (
          ${id}, ${strategy.authorId}, ${strategy.title},
          ${strategy.description}, ${strategy.code}, ${strategy.board},
          ${strategy.patch}, ${strategy.basedOnId}
        )
        on conflict (id) do nothing
        returning id
      `);
      if (made.length > 0) return id;
    }

    throw new Error("No free id for a new strategy.");
  });
}

/**
 * Changes a strategy's title and description, for its author. It says
 * whether there was such a strategy of theirs to change.
 */
export async function updateWords(
  database: Database,
  id: string,
  authorId: string,
  words: { title: string; description: string | null },
): Promise<boolean> {
  const changed = await database.execute(sql`
    update strategies
    set title = ${words.title},
        description = ${words.description},
        updated_at = now()
    where id = ${id} and author_id = ${authorId}
    returning id
  `);
  return changed.length > 0;
}

/**
 * Changes a strategy's board, for its author. The update it was first saved
 * in stays: the page says when it was made and when it was last changed.
 */
export async function updateBoard(
  database: Database,
  id: string,
  authorId: string,
  code: string,
  board: string,
): Promise<boolean> {
  const changed = await database.execute(sql`
    update strategies
    set code = ${code}, board = ${board}, updated_at = now()
    where id = ${id} and author_id = ${authorId}
    returning id
  `);
  return changed.length > 0;
}

/**
 * Deletes a strategy, for its author. Its votes go with it, and a copy of it
 * stands on its own from then on.
 */
export async function deleteOwnStrategy(
  database: Database,
  id: string,
  authorId: string,
): Promise<boolean> {
  const gone = await database.execute(sql`
    delete from strategies
    where id = ${id} and author_id = ${authorId}
    returning id
  `);
  return gone.length > 0;
}

/** Whether a strategy is there for everyone to see: stored and not hidden. */
export async function isLive(database: Database, id: string): Promise<boolean> {
  const found = await database.execute(sql`
    select 1 from strategies where id = ${id} and hidden_at is null
  `);
  return found.length > 0;
}

/**
 * What the planner says of a strategy opened in it: its title and whose it
 * is. The author's id is for the server to compare with whoever is asking,
 * and goes no further. Nothing comes back for a hidden strategy.
 */
export async function strategyForEditingRow(
  database: Database,
  id: string,
): Promise<{ title: string; author: Author; authorId: string } | null> {
  const [found] = await database.execute<
    AuthorRow & { title: string; author_id: string }
  >(sql`
    select s.title, s.author_id, u.username, u.display_username,
           u.verified_at is not null as verified
    from strategies s
    join users u on u.id = s.author_id
    where s.id = ${id} and s.hidden_at is null
  `);
  if (!found) return null;

  return {
    title: found.title,
    authorId: found.author_id,
    author: authorOf(found),
  };
}

/** A moment as a page is handed it: in UTC, to the millisecond. */
const told = (column: SQL) =>
  sql`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/**
 * A strategy as its own page shows it, or nothing for one that is hidden or
 * not there. A copy names the strategy it came from while that one can be
 * seen.
 */
export async function getStrategyPage(
  database: Database,
  id: string,
): Promise<StrategyPage | null> {
  const [found] = await database.execute<
    AuthorRow & {
      id: string;
      title: string;
      description: string | null;
      code: string;
      board: string;
      patch: string;
      score: number;
      created_at: string;
      updated_at: string;
      based_id: string | null;
      based_title: string | null;
      based_username: string | null;
      based_display_username: string | null;
      based_verified: boolean;
    }
  >(sql`
    select s.id, s.title, s.description, s.code, s.board, s.patch, s.score,
           ${told(sql`s.created_at`)} as created_at,
           ${told(sql`s.updated_at`)} as updated_at,
           u.username, u.display_username,
           u.verified_at is not null as verified,
           o.id as based_id, o.title as based_title,
           ou.username as based_username,
           ou.display_username as based_display_username,
           ou.verified_at is not null as based_verified
    from strategies s
    join users u on u.id = s.author_id
    left join strategies o on o.id = s.based_on_id and o.hidden_at is null
    left join users ou on ou.id = o.author_id
    where s.id = ${id} and s.hidden_at is null
  `);
  if (!found) return null;

  return {
    id: found.id,
    title: found.title,
    description: found.description,
    author: authorOf(found),
    board: found.board,
    patch: found.patch,
    score: found.score,
    createdAt: found.created_at,
    updatedAt: found.updated_at,
    code: found.code,
    basedOn:
      found.based_id === null || found.based_title === null
        ? null
        : {
            id: found.based_id,
            title: found.based_title,
            author: authorOf({
              username: found.based_username,
              display_username: found.based_display_username,
              verified: found.based_verified,
            }),
          },
  };
}

/**
 * The score of each of these strategies, by its id. One that is hidden or
 * not there is left out.
 */
export async function scoresOf(
  database: Database,
  ids: string[],
): Promise<Record<string, number>> {
  if (ids.length === 0) return {};

  const found = await database.execute<{ id: string; score: number }>(sql`
    select id, score from strategies
    where id in ${ids} and hidden_at is null
  `);
  return Object.fromEntries(found.map(({ id, score }) => [id, score]));
}
