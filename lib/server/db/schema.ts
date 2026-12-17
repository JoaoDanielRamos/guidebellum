import "server-only";

import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  type AnyPgColumn,
  type ExtraConfigColumn,
} from "drizzle-orm/pg-core";

import { MAX_CODE } from "../../board/code.ts";
import { MESSAGE_MAX, TOPICS } from "../../site/contact-rules.ts";
import { DESCRIPTION_KEPT_MAX, TITLE } from "../../strategies/rules.ts";

/** A number of the site's rules, written into a check as the number it is. */
const fixed = (rule: number) => sql.raw(String(rule));
const moment = (name: string) => timestamp(name, { withTimezone: true });
const made = () => moment("created_at").defaultNow().notNull();
const changed = () =>
  moment("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull();

// Every table has row level security on and no policy written. The site's
// own role owns the tables, and an owner is not held by it. Any other role
// reads and writes nothing, which matters on a host that also serves the
// tables of this schema over a web address of its own.

// The first five tables are the sign-in library's, with the columns its
// schema generator writes for the pinned version, the username plugin and
// rate limits kept in the database. `verified_at` is the site's own.

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    /** The library wants it. It is the display username once chosen. */
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    /** Always empty: a picture from another service is not kept. */
    image: text("image"),
    createdAt: made(),
    updatedAt: changed(),
    /** In lowercase, so a name is taken whatever its capitals. */
    username: text("username").unique(),
    /** As the player typed it. */
    displayUsername: text("display_username"),
    /** When the player last changed their username. Empty until they do. */
    usernameChangedAt: moment("username_changed_at"),
    /** When the Verified badge was given. */
    verifiedAt: moment("verified_at"),
  },
  (table) => [
    check(
      "users_username_lowercase",
      sql`${table.username} = lower(${table.username})`,
    ),
  ],
).enableRLS();

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: moment("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: made(),
    updatedAt: changed(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
).enableRLS();

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: moment("access_token_expires_at"),
    refreshTokenExpiresAt: moment("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: made(),
    updatedAt: changed(),
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
).enableRLS();

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: moment("expires_at").notNull(),
    createdAt: made(),
    updatedAt: changed(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
).enableRLS();

export const rateLimits = pgTable("rate_limits", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
}).enableRLS();

const shown = sql`hidden_at is null`;

/**
 * Highest or newest first, in the order a plain `order by ... desc` asks
 * for. Left to itself the index would put empty values last, which such a
 * query does not, and the database would then sort instead of using it.
 */
const down = (column: ExtraConfigColumn) => column.desc().nullsFirst();

export const strategies = pgTable(
  "strategies",
  {
    /** Ten random letters and digits. */
    id: text("id").primaryKey(),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    /** The board's code: every pick of the strategy lives in it. */
    code: text("code").notNull(),
    /** The board the code is laid out on, kept beside it to list by. */
    board: text("board").notNull(),
    /** The game update it was created in, which never changes. */
    patch: text("patch").notNull(),
    /** The sum of its votes. Only a vote writes it. */
    score: integer("score").default(0).notNull(),
    basedOnId: text("based_on_id").references(
      (): AnyPgColumn => strategies.id,
      { onDelete: "set null" },
    ),
    hiddenAt: moment("hidden_at"),
    createdAt: made(),
    updatedAt: changed(),
  },
  (table) => [
    check(
      "strategies_title_length",
      sql`char_length(${table.title}) between ${fixed(TITLE.min)} and ${fixed(TITLE.max)}`,
    ),
    check(
      "strategies_description_length",
      sql`char_length(${table.description}) <= ${fixed(DESCRIPTION_KEPT_MAX)}`,
    ),
    check(
      "strategies_code_length",
      sql`char_length(${table.code}) <= ${fixed(MAX_CODE)}`,
    ),
    // One index for each way the list is asked for, so that it stays a walk
    // along an index as it grows: top or new, of every board or of one, of
    // every update or of one. A hidden strategy is in none of them.
    index("strategies_top_idx")
      .on(down(table.score), down(table.createdAt))
      .where(shown),
    index("strategies_new_idx").on(down(table.createdAt)).where(shown),
    index("strategies_patch_top_idx")
      .on(table.patch, down(table.score), down(table.createdAt))
      .where(shown),
    index("strategies_patch_new_idx")
      .on(table.patch, down(table.createdAt))
      .where(shown),
    index("strategies_board_patch_top_idx")
      .on(table.board, table.patch, down(table.score), down(table.createdAt))
      .where(shown),
    index("strategies_board_patch_new_idx")
      .on(table.board, table.patch, down(table.createdAt))
      .where(shown),
    index("strategies_board_top_idx")
      .on(table.board, down(table.score), down(table.createdAt))
      .where(shown),
    index("strategies_board_new_idx")
      .on(table.board, down(table.createdAt))
      .where(shown),
    // A player's own page shows their hidden ones too.
    index("strategies_author_idx").on(table.authorId, down(table.createdAt)),
  ],
).enableRLS();

export const votes = pgTable(
  "votes",
  {
    strategyId: text("strategy_id")
      .notNull()
      .references(() => strategies.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    value: smallint("value").notNull(),
    createdAt: made(),
    updatedAt: changed(),
  },
  (table) => [
    primaryKey({
      name: "votes_pkey",
      columns: [table.strategyId, table.userId],
    }),
    index("votes_user_id_idx").on(table.userId),
    check("votes_value", sql`${table.value} in (-1, 1)`),
  ],
).enableRLS();

export const messages = pgTable(
  "messages",
  {
    /** Ten random letters and digits, as a strategy's. */
    id: text("id").primaryKey(),
    /** Whose it is, when it was sent signed in. */
    userId: text("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    /** Where the answer goes. It is shown to the site's owner alone. */
    email: text("email").notNull(),
    topic: text("topic", { enum: TOPICS }).notNull(),
    body: text("body").notNull(),
    createdAt: made(),
    /** When a reply was sent. */
    answeredAt: moment("answered_at"),
  },
  (table) => [
    check(
      "messages_topic",
      sql`${table.topic} in (${sql.raw(TOPICS.map((topic) => `'${topic}'`).join(", "))})`,
    ),
    check(
      "messages_body_length",
      sql`char_length(${table.body}) between 1 and ${fixed(MESSAGE_MAX)}`,
    ),
    index("messages_new_idx").on(down(table.createdAt)),
  ],
).enableRLS();

/** What the site's owner did on the Admin page, one row for each time. */
export const adminLog = pgTable("admin_log", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  action: text("action").notNull(),
  /** A username, a strategy's id or a message's id. */
  target: text("target").notNull(),
  createdAt: made(),
}).enableRLS();
