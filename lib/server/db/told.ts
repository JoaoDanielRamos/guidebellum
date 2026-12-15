import { sql, type SQL } from "drizzle-orm";

/** A moment as a page is handed it: in UTC, to the millisecond. */
export const told = (column: SQL) =>
  sql`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** A moment as exactly as the database keeps it, for a place in a list. */
export const toldExactly = (column: SQL) =>
  sql`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
