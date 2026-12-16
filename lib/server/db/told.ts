import { sql, type SQL } from "drizzle-orm";

/** A moment as a page is handed it: in UTC, to the millisecond. */
export const told = (column: SQL) =>
  sql`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** A player, out of the users table as `u`, as the `Author` a page shows. */
export const toldAuthor = (u: SQL) => sql`json_build_object(
  'username', coalesce(${u}.username, ''),
  'displayUsername', coalesce(${u}.display_username, ${u}.username, ''),
  'verified', ${u}.verified_at is not null
)`;

/** A moment as exactly as the database keeps it, for a place in a list. */
export const toldExactly = (column: SQL) =>
  sql`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
