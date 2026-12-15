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

export const TITLE = { min: 3, max: 80 };

export const DESCRIPTION_MAX = 2000;

/** How many new strategies one player may publish in 24 hours. */
export const DAILY_CAP = 20;

/** How many strategies the list loads at a time. */
export const PAGE_SIZE = 24;

/** The most strategies a player's own votes are asked about at once. */
export const MY_VOTES_MAX = 2 * PAGE_SIZE;

/** How many times one player may do something within a stretch of time. */
export type Limit = { windowMs: number; max: number };

/** Votes in a minute: more than a page of strategies, less than a script. */
export const VOTE_LIMIT: Limit = { windowMs: 60_000, max: 30 };

/** Changes to a player's own strategies in a minute, deleting included. */
export const EDIT_LIMIT: Limit = { windowMs: 60_000, max: 30 };

/** Said to a player who is over either. */
export const TOO_FAST = "That's a lot at once. Wait a minute, then try again.";

/** A vote as it is cast: up, down, or taken back. */
export type Vote = 1 | -1 | 0;

/** Whether a value is a vote. What a browser sends is not known to be one. */
export function isVote(value: unknown): value is Vote {
  return value === 1 || value === -1 || value === 0;
}

/**
 * How long a text is, as the database counts it: by character, where an
 * emoji is one and not the two that a string's own length makes of it.
 */
export function lengthOf(text: string): number {
  return Array.from(text).length;
}

/**
 * Marks that turn the text around them to run the other way. Left in, one
 * could reach past the words it came with on a page.
 */
const TURNS = /[‪-‮⁦-⁩]/g;

/** A title is one line: every run of blanks and of what is no text is one space. */
function cleanTitle(title: string): string {
  return title
    .replace(TURNS, "")
    .replace(/[\p{Cc}\s]+/gu, " ")
    .trim();
}

/**
 * A description keeps its line breaks, however they were sent, and its tabs.
 * Whatever else is no text is taken out: the database refuses some of it.
 * A message to the site is cleaned the same way.
 */
export function cleanDescription(description: string): string {
  return description
    .replace(/\r\n?/g, "\n")
    .replace(TURNS, "")
    .replace(/[^\P{Cc}\n\t]/gu, "")
    .trim();
}

/** A strategy's title and description, as its author typed them. */
export type TitleAndDescription = { title: string; description: string };

type CheckedTitleAndDescription =
  | { ok: true; title: string; description: string | null }
  | { ok: false; field: "title" | "description"; message: string };

/**
 * A strategy's title and description as they are kept, or which of the two
 * is wrong and why, in words for the form. An empty description is none.
 */
export function checkTitleAndDescription(
  input: TitleAndDescription,
): CheckedTitleAndDescription {
  const tooLong = `Up to ${DESCRIPTION_MAX.toLocaleString("en-US")} characters.`;

  const title = typeof input?.title === "string" ? cleanTitle(input.title) : "";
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
  if (typeof sent !== "string") {
    return { ok: false, field: "description", message: tooLong };
  }
  const description = cleanDescription(sent);
  if (lengthOf(description) > DESCRIPTION_MAX) {
    return { ok: false, field: "description", message: tooLong };
  }

  return { ok: true, title, description: description || null };
}

type Board =
  { ok: true; code: string; board: string } | { ok: false; message: string };

const UNREADABLE = "That board could not be read.";

/** Said of a board with nothing on it, which is no strategy yet. */
export const NO_SQUADS = "Place a squad on the board first.";

/**
 * A strategy's board, from the code a publish or an edit was sent with: the
 * board it is laid out on, read from the code and never taken on trust, and
 * the code as the site itself writes it. The same board can be sent as more
 * than one text, with something after its end say, and is kept as one. A
 * board with no squad on it is no strategy.
 */
export function readBoard(code: unknown, tables: CodeTables): Board {
  const layout =
    typeof code === "string" ? unpackLayout(code, tables) : undefined;
  if (!layout) return { ok: false, message: UNREADABLE };
  if (layout.squads.length === 0) {
    return { ok: false, message: NO_SQUADS };
  }

  const written = packLayout(layout, tables);
  if (!written || written.length > MAX_CODE) {
    return { ok: false, message: UNREADABLE };
  }

  return { ok: true, code: written, board: layout.board };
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
  const counted = (count: number, one: string, many: string) =>
    count === 0 ? [] : [`${count} ${count === 1 ? one : many}`];

  const parts = [
    ...counted(yourPlan.specialists.length, "specialist", "specialists"),
    ...counted(yourPlan.lineups.length, "starting lineup", "starting lineups"),
    ...counted(
      yourPlan.reinforcements.length,
      "power or support card",
      "powers and support cards",
    ),
  ];
  if (parts.length === 0) return undefined;

  const last = parts.pop()!;
  const total =
    yourPlan.specialists.length +
    yourPlan.lineups.length +
    yourPlan.reinforcements.length;

  return {
    what: parts.length > 0 ? `${parts.join(", ")} and ${last}` : last,
    one: total === 1,
  };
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

const ID_LENGTH = 10;
const ID_CHARACTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const ID = /^[A-Za-z0-9]{10}$/;

/**
 * A byte below this picks every character equally often: it is the largest
 * multiple of their number that a byte can reach. The few bytes from it up
 * are thrown away, or the first characters would come up more than the rest.
 */
const ID_FAIR = 256 - (256 % ID_CHARACTERS.length);

/** Whether a text is shaped like a strategy's id. It says nothing of whether one exists. */
export function isStrategyId(text: unknown): text is string {
  return typeof text === "string" && ID.test(text);
}

/**
 * The id of the strategy a text names: the id itself, or the address of the
 * strategy's page or of its board in the planner, as it is copied out of a
 * browser. Nothing for a text that names none.
 */
export function strategyIdIn(text: unknown): string | undefined {
  if (typeof text !== "string") return undefined;

  const typed = text.trim();
  if (ID.test(typed)) return typed;

  const named =
    /\/strategies\/([A-Za-z0-9]+)\/?(?:[?#]|$)/.exec(typed) ??
    /[?&]strategy=([A-Za-z0-9]+)(?:[&#]|$)/.exec(typed);

  return named && ID.test(named[1]) ? named[1] : undefined;
}

/**
 * The ids a page asks about at once, out of an address: with commas between
 * them, and each one once. Nothing for a text that names none, that names
 * something that is no id, or that names more than a page ever holds.
 */
export function readIds(text: string | null): string[] | undefined {
  if (!text) return undefined;

  const ids = [...new Set(text.split(","))];
  if (ids.length > MY_VOTES_MAX || !ids.every(isStrategyId)) return undefined;

  return ids;
}

/**
 * A new strategy's id: ten random letters and digits. Two could come out the
 * same, once in a very long while, so whoever stores one tries again then.
 */
export function newId(
  random: (bytes: Uint8Array) => Uint8Array = (bytes) =>
    crypto.getRandomValues(bytes),
): string {
  let id = "";

  // One draw is nearly always enough. A source that never gives a byte that
  // can be used is broken, and is not waited on.
  for (let draws = 0; id.length < ID_LENGTH; draws += 1) {
    if (draws === 32) throw new Error("No random bytes to make an id from.");

    for (const byte of random(new Uint8Array(2 * ID_LENGTH))) {
      if (byte < ID_FAIR && id.length < ID_LENGTH) {
        id += ID_CHARACTERS[byte % ID_CHARACTERS.length];
      }
    }
  }

  return id;
}

const BOARDS = ["all", "1v1", "2v2", "2v2-compact"] as const;
const SORTS = ["new", "top"] as const;
const UPDATES = ["current", "all"] as const;

/**
 * What the list is asked for. The first of each is what it shows when its
 * address says nothing: every board, the newest first, the current update.
 */
export type ListQuery = {
  board: (typeof BOARDS)[number];
  sort: (typeof SORTS)[number];
  updates: (typeof UPDATES)[number];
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
    board: pick(BOARDS, params.get("board")),
    sort: pick(SORTS, params.get("sort")),
    updates: pick(UPDATES, params.get("updates")),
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
  if (query.board !== BOARDS[0]) params.set("board", query.board);
  if (query.sort !== SORTS[0]) params.set("sort", query.sort);
  if (query.updates !== UPDATES[0]) params.set("updates", query.updates);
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
  /^(-?\d{1,10})\.([A-Za-z0-9]{10})\.(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z)$/;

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
  // Zero is zero, whatever sign it was written with.
  const score = Number(digits) || 0;
  if (Math.abs(score) > SCORE_MAX) return undefined;
  // The pattern lets a thirteenth month through. The calendar does not.
  if (Number.isNaN(Date.parse(createdAt.replace(/\.\d+Z$/, "Z")))) {
    return undefined;
  }

  return { score, createdAt, id };
}
