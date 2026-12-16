import "server-only";

import { sql } from "drizzle-orm";

import type { CodeTables } from "../board/code.ts";
import {
  DAILY_CAP,
  PAGE_SIZE,
  checkTitleAndDescription,
  decodeCursor,
  encodeCursor,
  isStrategyId,
  readBoard,
  type ListQuery,
  type TitleAndDescription,
} from "../strategies/rules.ts";
import { newId } from "../site/ids.ts";
import type { Refused } from "../site/refused.ts";
import type { Database, Handle } from "./db/index.ts";
import { told, toldAuthor, toldExactly } from "./db/told.ts";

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
  gameUpdate: string;
  score: number;
  createdAt: string;
  updatedAt: string;
  code: string;
};

/** A stretch of a list, and the place the next one goes on from, if any. */
export type StrategyList = { items: StrategySummary[]; next?: string };

/** A strategy as its own page shows it. */
export type StrategyPage = StrategySummary & {
  description: string | null;
  /** The strategy it was copied from, while that one is there to be seen. */
  basedOn: { id: string; title: string; author: Author } | null;
};

/**
 * What a publish hands over, once its title, description and board were
 * checked.
 */
export type NewStrategy = {
  authorId: string;
  title: string;
  description: string | null;
  /** The board's code, which holds every pick of the strategy. */
  code: string;
  /** The board the code is laid out on. */
  board: string;
  /** The game update it is saved in. */
  gameUpdate: string;
  /** The strategy it is a copy of, when it is one. */
  basedOnId: string | null;
};

/** The columns of a `StrategySummary`, of the strategy `s` by the user `u`. */
const SUMMARY = sql`
  s.id, s.title, ${toldAuthor(sql`u`)} as author, s.board,
  s.patch as "gameUpdate", s.score,
  ${told(sql`s.created_at`)} as "createdAt",
  ${told(sql`s.updated_at`)} as "updatedAt", s.code
`;

/** How many strategies a player has published in the last 24 hours. */
export async function countRecent(
  handle: Handle,
  authorId: string,
): Promise<number> {
  const [found] = await handle.execute<{ count: number }>(sql`
    select count(*)::int as count from strategies
    where author_id = ${authorId} and created_at > now() - interval '24 hours'
  `);
  return found?.count ?? 0;
}

/**
 * Stores a new strategy and answers with its id, or with nothing when its
 * author has reached the cap for a day. The author's publishes go one at a
 * time, so that two sent in the same moment cannot both slip in under the
 * cap.
 */
export function insertStrategy(
  database: Database,
  strategy: NewStrategy,
  cap = DAILY_CAP,
): Promise<string | undefined> {
  return database.transaction(async (tx) => {
    await tx.execute(sql`
      select 1 from users where id = ${strategy.authorId} for update
    `);
    if ((await countRecent(tx, strategy.authorId)) >= cap) return undefined;

    const id = newId();
    await tx.execute(sql`
      insert into strategies
        (id, author_id, title, description, code, board, patch, based_on_id)
      values (
        ${id}, ${strategy.authorId}, ${strategy.title},
        ${strategy.description}, ${strategy.code}, ${strategy.board},
        ${strategy.gameUpdate}, ${strategy.basedOnId}
      )
    `);
    return id;
  });
}

/**
 * Changes the title and the description of a strategy of its author, and its
 * board where one is sent. All are checked before anything is written, and
 * they are written in one statement, so a strategy is never half saved. The
 * update it was first saved in stays.
 *
 * Answers with what is wrong with what was sent, or else with whether the
 * strategy was there to change and theirs. A hidden one is gone for its author
 * too, so what was hidden is what is shown again.
 */
export async function updateOwnStrategy(
  database: Database,
  id: string,
  authorId: string,
  sent: TitleAndDescription & { code?: string },
  tables: CodeTables,
): Promise<boolean | Refused<keyof TitleAndDescription>> {
  const checked = checkTitleAndDescription(sent);
  if (!checked.ok) return { error: checked.message, field: checked.field };
  const board =
    sent.code === undefined ? undefined : readBoard(sent.code, tables);
  if (board && !board.ok) return { error: board.message };

  const changed = await database.execute(sql`
    update strategies
    set title = ${checked.title},
        description = ${checked.description},
        ${board ? sql`code = ${board.code}, board = ${board.board},` : sql``}
        updated_at = now()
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
export type FoundStrategy = StrategySummary & { hidden: boolean };

/** A strategy by its id, for the site's owner: a hidden one is found too. */
export async function findStrategy(
  database: Database,
  id: string,
): Promise<FoundStrategy | null> {
  if (!isStrategyId(id)) return null;

  const [found] = await database.execute<FoundStrategy>(sql`
    select ${SUMMARY}, s.hidden_at is not null as hidden
    from strategies s
    join users u on u.id = s.author_id
    where s.id = ${id}
  `);
  return found ?? null;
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

/** What the planner needs of a strategy that is opened in it. */
export type StrategyForEditing = Pick<
  StrategyPage,
  "title" | "description" | "code" | "gameUpdate" | "author"
> & {
  /** For the server to compare with whoever is asking. It goes no further. */
  authorId: string;
};

/** A strategy for the planner. Nothing comes back for a hidden one. */
export async function strategyForEditingRow(
  database: Database,
  id: string,
): Promise<StrategyForEditing | null> {
  const [found] = await database.execute<StrategyForEditing>(sql`
    select s.title, s.description, s.code, s.patch as "gameUpdate",
           s.author_id as "authorId", ${toldAuthor(sql`u`)} as author
    from strategies s
    join users u on u.id = s.author_id
    where s.id = ${id} and s.hidden_at is null
  `);
  return found ?? null;
}

/**
 * A strategy as its own page shows it, or nothing for one that is hidden or
 * not there. A copy names the strategy it came from while that one can be
 * seen.
 */
export async function getStrategyPage(
  database: Database,
  id: string,
): Promise<StrategyPage | null> {
  const [found] = await database.execute<StrategyPage>(sql`
    select ${SUMMARY}, s.description,
           case when o.id is not null then json_build_object(
             'id', o.id, 'title', o.title, 'author', ${toldAuthor(sql`ou`)}
           ) end as "basedOn"
    from strategies s
    join users u on u.id = s.author_id
    left join strategies o on o.id = s.based_on_id and o.hidden_at is null
    left join users ou on ou.id = o.author_id
    where s.id = ${id} and s.hidden_at is null
  `);
  return found ?? null;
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
  const found = await database.execute<StrategySummary & { place: string }>(sql`
    select ${SUMMARY}, ${toldExactly(sql`s.created_at`)} as place
    from strategies s
    join users u on u.id = s.author_id
    where ${sql.join(asked, sql` and `)}
    order by ${top ? sql`s.score desc, ` : sql``}s.created_at desc, s.id desc
    limit ${PAGE_SIZE + 1}
  `);
  const shown = found.slice(0, PAGE_SIZE);
  const last = found.length > PAGE_SIZE ? shown.at(-1) : undefined;

  return {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    items: shown.map(({ place, ...summary }) => summary),
    ...(last && {
      next: encodeCursor({
        score: last.score,
        createdAt: last.place,
        id: last.id,
      }),
    }),
  };
}
