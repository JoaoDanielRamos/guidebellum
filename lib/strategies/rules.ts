/**
 * The rules for strategies that need no database: what a title and a
 * description may be, who may publish and vote, what a strategy's id looks
 * like, and how the list's filters and a place in it are written in an
 * address. The server checks with them whatever a form did, and the forms
 * use the same ones.
 */

// The paths here are written out in full, with no `@/`, so the tests can load
// this file with nothing but Node.
import {
  MAX_CODE,
  packLayout,
  unpackLayout,
  type CodeTables,
} from "../board/code.ts";
import { hasGone, withoutGone } from "../board/layout.ts";
import { ASKS } from "../board/planner-links.ts";
import { isId } from "../site/ids.ts";
import { cleanLine, lengthOf, upTo } from "../site/text.ts";
import type { Refused } from "../site/refused.ts";
import {
  cleanDescription,
  descriptionLength,
  sameDescription,
} from "./description.ts";

/**
 * How long a title and a description can be. The words of a description are
 * counted as they are read, and what is kept says which are a heading, a list
 * or bold as well, which takes more room. The database checks the title and
 * what is kept, so a change to those needs a migration: run
 * `npm run db:generate`.
 */
export const TITLE = { min: 3, max: 80 };
export const DESCRIPTION_MAX = 4000;
export const DESCRIPTION_KEPT_MAX = 40_000;

/** How many new strategies one player may publish in 24 hours. */
export const DAILY_CAP = 20;

/** How many strategies the list loads at a time. */
export const PAGE_SIZE = 24;

/** The most strategies a page asks about at once, for votes or for scores. */
export const IDS_AT_ONCE = 2 * PAGE_SIZE;

/** A vote as it is cast: up, down, or taken back. */
export type Vote = 1 | -1 | 0;

/** Whether a value is a vote. What a browser sends is not known to be one. */
export function isVote(value: unknown): value is Vote {
  return value === 1 || value === -1 || value === 0;
}

/** A strategy's title and description, as its author typed them. */
export type TitleAndDescription = { title: string; description: string };

type CheckedTitleAndDescription =
  | { ok: true; title: string; description: string | null }
  | { ok: false; field: "title" | "description"; message: string };

const TOO_MANY_LINES =
  "Too many separate lines, or too much bold and italic. Join some of them.";

/**
 * A strategy's title and description as they are kept, or which of the two
 * is wrong and why, in words for the form. An empty description is none.
 */
export function checkTitleAndDescription(
  input: TitleAndDescription,
): CheckedTitleAndDescription {
  const title = typeof input?.title === "string" ? cleanLine(input.title) : "";
  const size = lengthOf(title);
  if (size < TITLE.min || size > TITLE.max) {
    return {
      ok: false,
      field: "title",
      message: `${TITLE.min} to ${TITLE.max} characters.`,
    };
  }

  // Nothing sent for a description is the same as an empty one.
  const sent: unknown = input?.description ?? "";
  const description =
    typeof sent === "string" ? cleanDescription(sent) : undefined;
  if (
    description === undefined ||
    descriptionLength(description) > DESCRIPTION_MAX
  ) {
    return { ok: false, field: "description", message: upTo(DESCRIPTION_MAX) };
  }
  // Short enough to read, and still too much to keep.
  if (lengthOf(description) > DESCRIPTION_KEPT_MAX) {
    return { ok: false, field: "description", message: TOO_MANY_LINES };
  }

  return { ok: true, title, description: description || null };
}

/** Whether two would be kept as the same title and the same description. */
export function sameWords(
  one: TitleAndDescription,
  other: TitleAndDescription,
): boolean {
  return (
    cleanLine(one.title) === cleanLine(other.title) &&
    sameDescription(one.description, other.description)
  );
}

/**
 * What an author's changes to a strategy are, and what is sent to save them, or
 * nothing when there are none. A board is saved without what the game no longer
 * has, so it is only sent when it changed: a new title alone leaves an older
 * board as it was. The analytics call a title and a description "words".
 */
export function changesTo(
  saved: TitleAndDescription & { code: string },
  { title, description, code }: TitleAndDescription & { code: string },
):
  | {
      part: "board" | "words" | "both";
      sent: TitleAndDescription & { code?: string };
    }
  | undefined {
  const words = !sameWords(saved, { title, description });
  if (code !== saved.code) {
    return {
      part: words ? "both" : "board",
      sent: { title, description, code },
    };
  }
  return words ? { part: "words", sent: { title, description } } : undefined;
}

/** What is wrong with the two, said away from the field it is about. */
export function sayProblem({
  error,
  field,
}: Refused<keyof TitleAndDescription>): string {
  if (!field) return error;

  return `${field === "title" ? "Title" : "Description"}: ${error}`;
}

type CheckedBoard =
  | {
      ok: true;
      code: string;
      board: string;
      /** Whether it had something the game no longer has, now left out. */
      hadGone: boolean;
    }
  | { ok: false; message: string };

const UNREADABLE = "That board could not be read.";

/** Said of a board with nothing on it, which is no strategy yet. */
export const NO_SQUADS = "Place a squad on the board first.";

/**
 * A strategy's board, from the code a publish or an edit was sent with: the
 * board it is laid out on, read from the code and never taken on trust, and
 * the code as the site itself writes it. The same board can be sent as more
 * than one text, with something after its end say, and is kept as one. What
 * the game no longer has is left out, whatever an old page sent. A board with
 * no squad on it is no strategy.
 */
export function readBoard(code: unknown, tables: CodeTables): CheckedBoard {
  const layout =
    typeof code === "string" ? unpackLayout(code, tables) : undefined;
  if (!layout) return { ok: false, message: UNREADABLE };
  if (layout.squads.length === 0) {
    return { ok: false, message: NO_SQUADS };
  }

  const written = packLayout(withoutGone(layout), tables);
  if (!written || written.length > MAX_CODE) {
    return { ok: false, message: UNREADABLE };
  }

  return {
    ok: true,
    code: written,
    board: layout.board,
    hadGone: hasGone(layout),
  };
}

/**
 * What Your Plan brings along when the board is saved, in words: "2
 * specialists, 3 starting lineups and 3 powers and support cards". Nothing
 * when there is nothing in it. `one` says whether it is a single thing, for
 * the words that follow.
 */
export function comesWithBoard(yourPlan: {
  specialists: readonly unknown[];
  lineups: readonly unknown[];
  reinforcements: readonly unknown[];
}): { what: string; one: boolean } | undefined {
  const { specialists, lineups, reinforcements } = yourPlan;
  const total = specialists.length + lineups.length + reinforcements.length;
  if (total === 0) return undefined;

  const counted = (
    { length }: readonly unknown[],
    one: string,
    many: string,
  ) => (length === 0 ? [] : [`${length} ${length === 1 ? one : many}`]);
  const parts = [
    ...counted(specialists, "specialist", "specialists"),
    ...counted(lineups, "starting lineup", "starting lineups"),
    ...counted(
      reinforcements,
      "power or support card",
      "powers and support cards",
    ),
  ];

  return { what: new Intl.ListFormat("en-GB").format(parts), one: total === 1 };
}

/**
 * Whether a signed-in player may publish and vote. They need a username and
 * a confirmed email.
 */
export function canTakePart(user: {
  username: string | null;
  emailVerified: boolean;
}): "ok" | "no-username" | "unconfirmed" {
  if (!user.username) return "no-username";
  return user.emailVerified ? "ok" : "unconfirmed";
}

/** Whether a text is shaped like a strategy's id. It says nothing of whether one exists. */
export function isStrategyId(text: unknown): text is string {
  return isId(text);
}

/**
 * The id of the strategy a text names: the id itself, or the address of the
 * strategy's page or of its board in the planner, as it is copied out of a
 * browser. Nothing for a text that names none.
 */
export function strategyIdIn(text: unknown): string | undefined {
  if (typeof text !== "string") return undefined;

  const typed = text.trim();
  if (isStrategyId(typed)) return typed;

  const named =
    /\/strategies\/([A-Za-z0-9]+)\/?(?:[?#]|$)/.exec(typed) ??
    new RegExp(`[?&]${ASKS.strategy}=([A-Za-z0-9]+)(?:[&#]|$)`).exec(typed);

  return named && isStrategyId(named[1]) ? named[1] : undefined;
}

/**
 * The ids a page asks about at once, out of an address: with commas between
 * them, and each one once. Nothing for a text that names none, that names
 * something that is no id, or that names more than a page ever holds.
 */
export function readIds(text: string | null): string[] | undefined {
  if (!text) return undefined;

  const ids = [...new Set(text.split(","))];
  if (ids.length > IDS_AT_ONCE || !ids.every(isStrategyId)) return undefined;

  return ids;
}

/**
 * The boards the list can be narrowed to, or all of them. They are named here
 * so that a browser needs none of the game's data to read an address, and
 * `parts-from-code.ts` holds them to the boards there are.
 */
export const LIST_BOARDS = ["all", "1v1", "2v2", "2v2-compact"] as const;

/** The orders the list can come in. */
export const SORTS = ["new", "top"] as const;

/**
 * What the list is asked for. The first of each is what it shows when its
 * address says nothing: every board, the newest first.
 */
export type ListQuery = {
  board: (typeof LIST_BOARDS)[number];
  sort: (typeof SORTS)[number];
  /** The place Show More goes on from. */
  after?: string;
};

function pick<Value extends string>(
  known: readonly Value[],
  value: string | null,
): Value {
  return known.find((each) => each === value) ?? known[0];
}

/** The list's filters from its address. Unknown values fall back to the defaults. */
export function readListQuery(params: URLSearchParams): ListQuery {
  const query: ListQuery = {
    board: pick(LIST_BOARDS, params.get("board")),
    sort: pick(SORTS, params.get("sort")),
  };

  const after = params.get("after");
  if (after !== null && decodeCursor(after)) query.after = after;

  return query;
}

/**
 * The filters as they go in an address, without the "?". The defaults are
 * left out, so the plain list has a plain address and one view has one.
 */
export function listQueryString(query: ListQuery): string {
  const params = new URLSearchParams();
  if (query.board !== LIST_BOARDS[0]) params.set("board", query.board);
  if (query.sort !== SORTS[0]) params.set("sort", query.sort);
  if (query.after) params.set("after", query.after);
  return params.toString();
}

/**
 * A place in the list: the last strategy of what was loaded, by what the
 * list is sorted on. The time is as exact as the database keeps it, to the
 * millionth of a second, or strategies made in the same thousandth could be
 * skipped or shown twice.
 */
export type Cursor = { score: number; createdAt: string; id: string };

const CURSOR =
  /^(-?\d{1,10})\.([A-Za-z0-9]+)\.(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z)$/;

/** The widest a score can be in the database. */
const SCORE_MAX = 2 ** 31 - 1;

export function encodeCursor(cursor: Cursor): string {
  return `${cursor.score}.${cursor.id}.${cursor.createdAt}`;
}

/** A place read back from an address, or nothing when it is not one. */
export function decodeCursor(text: string): Cursor | undefined {
  const found = typeof text === "string" ? CURSOR.exec(text) : null;
  if (!found) return undefined;

  const [, digits, id, createdAt] = found;
  if (!isStrategyId(id)) return undefined;

  // Zero is zero, whatever sign it was written with.
  const score = Number(digits) || 0;
  if (Math.abs(score) > SCORE_MAX) return undefined;
  // The pattern lets a thirteenth month through. The calendar does not.
  if (Number.isNaN(Date.parse(createdAt.replace(/\.\d+Z$/, "Z")))) {
    return undefined;
  }

  return { score, createdAt, id };
}
