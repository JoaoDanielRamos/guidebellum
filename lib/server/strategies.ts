import "server-only";

import { sql, type SQL } from "drizzle-orm";

import { USERNAME } from "../account-rules.ts";
import type { CodeTables } from "../board-code.ts";
import {
  DAILY_CAP,
  PAGE_SIZE,
  checkWords,
  decodeCursor,
  encodeCursor,
  isStrategyId,
  newId,
  readBoard,
  type ListQuery,
} from "../strategy-rules.ts";
import type { Database } from "./db/index.ts";

/** A player as a page shows them beside a strategy. */
export type Author = {
  /** In lowercase: what a player is told apart by, whatever the capitals. */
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

/** A strategy as a row of a list shows it. */
export type StrategyListing = StrategySummary & {
  /** How its plan begins, or nothing where it has none. */
  firstLine: string | null;
};

/** A stretch of a list, and the place the next one goes on from, if any. */
export type StrategyList = { items: StrategyListing[]; next?: string };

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
 * whether there was such a strategy of theirs to change. A hidden one is
 * gone for its author too, so what was hidden is what is shown again.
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
    where id = ${id} and author_id = ${authorId} and hidden_at is null
    returning id
  `);
  return changed.length > 0;
}

/**
 * Changes a strategy's board, for its author, unless it is hidden. The
 * update it was first saved in stays: the page says when it was made and
 * when it was last changed.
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
    where id = ${id} and author_id = ${authorId} and hidden_at is null
    returning id
  `);
  return changed.length > 0;
}

/**
 * Deletes a strategy, for its author, hidden or not: it is theirs to take
 * away. Its votes go with it, and a copy of it stands on its own from then
 * on.
 */
/** What is wrong with a save that was sent, and which field it is about. */
export type Unsaved = { message: string; field?: "title" | "description" };

/**
 * Saves the board and the words of a strategy of its author, as one. Both
 * are checked before anything is written, and they are written in one
 * statement, so a strategy is never half saved. The update it was first
 * saved in stays.
 *
 * Answers with what is wrong with what was sent, or else with whether the
 * strategy was there to change and theirs.
 */
export async function saveWhole(
  database: Database,
  id: string,
  authorId: string,
  sent: { title: string; description: string; code: string },
  tables: CodeTables,
): Promise<boolean | Unsaved> {
  const words = checkWords(sent);
  if (!words.ok) return { message: words.message, field: words.field };
  const board = readBoard(sent?.code, tables);
  if (!board.ok) return { message: board.message };

  const changed = await database.execute(sql`
    update strategies
    set title = ${words.title},
        description = ${words.description},
        code = ${board.code},
        board = ${board.board},
        updated_at = now()
    where id = ${id} and author_id = ${authorId} and hidden_at is null
    returning id
  `);
  return changed.length > 0;
}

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

/** A strategy as the site's owner finds it on the Admin page, hidden or not. */
export type FoundStrategy = {
  id: string;
  title: string;
  author: Author;
  board: string;
  patch: string;
  score: number;
  hidden: boolean;
};

/** A strategy by its id, for the site's owner: a hidden one is found too. */
export async function findStrategy(
  database: Database,
  id: string,
): Promise<FoundStrategy | null> {
  if (!isStrategyId(id)) return null;

  const [found] = await database.execute<
    AuthorRow & {
      id: string;
      title: string;
      board: string;
      patch: string;
      score: number;
      hidden: boolean;
    }
  >(sql`
    select s.id, s.title, s.board, s.patch, s.score,
           s.hidden_at is not null as hidden,
           u.username, u.display_username,
           u.verified_at is not null as verified
    from strategies s
    join users u on u.id = s.author_id
    where s.id = ${id}
  `);
  if (!found) return null;

  return {
    id: found.id,
    title: found.title,
    author: authorOf(found),
    board: found.board,
    patch: found.patch,
    score: found.score,
    hidden: found.hidden,
  };
}

/**
 * Hides a strategy from everyone, or shows it again, for the site's owner.
 * Its votes and its dates stay as they are, and one hidden twice keeps the
 * moment it was first hidden. It says whether there was such a strategy.
 */
export async function hideStrategy(
  database: Database,
  id: string,
  hidden: boolean,
): Promise<boolean> {
  const changed = await database.execute(
    hidden
      ? sql`
          update strategies set hidden_at = coalesce(hidden_at, now())
          where id = ${id} returning id
        `
      : sql`
          update strategies set hidden_at = null where id = ${id} returning id
        `,
  );
  return changed.length > 0;
}

/**
 * Deletes a strategy whoever wrote it, for the site's owner. Its votes go
 * with it, and a copy of it stands on its own from then on.
 */
export async function deleteStrategyRow(
  database: Database,
  id: string,
): Promise<boolean> {
  const gone = await database.execute(sql`
    delete from strategies where id = ${id} returning id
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
): Promise<{
  title: string;
  description: string | null;
  code: string;
  patch: string;
  author: Author;
  authorId: string;
} | null> {
  const [found] = await database.execute<
    AuthorRow & {
      title: string;
      description: string | null;
      code: string;
      patch: string;
      author_id: string;
    }
  >(sql`
    select s.title, s.description, s.code, s.patch, s.author_id,
           u.username, u.display_username,
           u.verified_at is not null as verified
    from strategies s
    join users u on u.id = s.author_id
    where s.id = ${id} and s.hidden_at is null
  `);
  if (!found) return null;

  return {
    title: found.title,
    description: found.description,
    code: found.code,
    patch: found.patch,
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
  if (
    username.length < USERNAME.min ||
    username.length > USERNAME.max ||
    !USERNAME.pattern.test(username)
  ) {
    return null;
  }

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
    where u.username = ${username.toLowerCase()}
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

/** A moment as exactly as the database keeps it, for a place in a list. */
const exact = (column: SQL) =>
  sql`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

/** The most a row shows of the first line of a plan. It is cut to one line. */
const FIRST_LINE = 200;

/**
 * A stretch of the list: the strategies that can be seen, the best first or
 * the newest first, of the board and the update that were asked for, and of
 * one player where a username is given. It goes on from the place the
 * stretch before it ended on, which holds whatever is voted on or published
 * in between: nothing is shown twice, and nothing is skipped.
 */
export async function listStrategies(
  database: Database,
  query: ListQuery,
  {
    current,
    author,
  }: {
    /** The game's update of the day, which "current" keeps the list to. */
    current: string;
    /** The username of the one player whose strategies are listed. */
    author?: string;
  },
): Promise<StrategyList> {
  const top = query.sort === "top";
  const place = query.after ? decodeCursor(query.after) : undefined;

  const asked = [sql`s.hidden_at is null`];
  if (query.board !== "all") asked.push(sql`s.board = ${query.board}`);
  if (query.updates === "current") asked.push(sql`s.patch = ${current}`);
  if (author !== undefined) {
    asked.push(sql`s.author_id = (
      select id from users where username = ${author.toLowerCase()}
    )`);
  }
  if (place) {
    asked.push(
      top
        ? sql`(s.score, s.created_at, s.id)
            < (${place.score}, ${place.createdAt}::timestamptz, ${place.id})`
        : sql`(s.created_at, s.id)
            < (${place.createdAt}::timestamptz, ${place.id})`,
    );
  }

  // One more than a stretch holds, to know whether another follows.
  const found = await database.execute<
    AuthorRow & {
      id: string;
      title: string;
      first_line: string | null;
      code: string;
      board: string;
      patch: string;
      score: number;
      created_at: string;
      updated_at: string;
      place_at: string;
    }
  >(sql`
    select s.id, s.title, s.code, s.board, s.patch, s.score,
           left(split_part(s.description, chr(10), 1), ${FIRST_LINE})
             as first_line,
           ${told(sql`s.created_at`)} as created_at,
           ${told(sql`s.updated_at`)} as updated_at,
           ${exact(sql`s.created_at`)} as place_at,
           u.username, u.display_username,
           u.verified_at is not null as verified
    from strategies s
    join users u on u.id = s.author_id
    where ${sql.join(asked, sql` and `)}
    order by ${top ? sql`s.score desc, ` : sql``}s.created_at desc, s.id desc
    limit ${PAGE_SIZE + 1}
  `);

  const shown = found.slice(0, PAGE_SIZE);
  const last = shown.at(-1);

  return {
    items: shown.map((row) => ({
      id: row.id,
      title: row.title,
      firstLine: row.first_line,
      author: authorOf(row),
      board: row.board,
      patch: row.patch,
      score: row.score,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      code: row.code,
    })),
    ...(last && found.length > PAGE_SIZE
      ? {
          next: encodeCursor({
            score: last.score,
            createdAt: last.place_at,
            id: last.id,
          }),
        }
      : {}),
  };
}
