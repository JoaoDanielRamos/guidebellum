import "server-only";

import { getTableName, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "../../../lib/server/db/schema.ts";

/** The database an address leads to, whichever of its doors it names. */
function placeOf(address: string | undefined) {
  if (!address) return undefined;

  const { username, hostname, pathname } = new URL(address);

  return `${username}@${hostname}${pathname}`;
}

/**
 * The database the tests run on, or nothing when `TEST_DATABASE_URL` is not
 * set, so that they are skipped. `reset` empties every table, which is why
 * the address may not be that of the database the site itself uses. `close`
 * lets go of the connections, without which the test run would not end.
 */
export function testDb() {
  const address = process.env.TEST_DATABASE_URL;
  if (!address) return undefined;

  for (const name of ["POSTGRES_URL", "POSTGRES_URL_NON_POOLING"]) {
    if (placeOf(process.env[name]) === placeOf(address)) {
      throw new Error(
        `TEST_DATABASE_URL is the same database as ${name}. The tests empty every table: give them a database of their own.`,
      );
    }
  }

  // Votes cast at the same moment need a connection each.
  const client = postgres(address, { max: 10, onnotice: () => {} });
  const db = drizzle(client, { schema });
  const tables = Object.values(schema).flatMap((value) =>
    is(value, PgTable) ? sql.identifier(getTableName(value)) : [],
  );

  return {
    db,
    async reset() {
      await db.execute(
        sql`truncate table ${sql.join(tables, sql`, `)} restart identity cascade`,
      );
    },
    close: () => client.end(),
  };
}

/** A player to put in the database by hand. */
export const player = (
  id: string,
  name: string,
  more: Partial<typeof schema.users.$inferInsert> = {},
) => ({
  id,
  name,
  email: `${id}@example.test`,
  username: name.toLowerCase(),
  displayUsername: name,
  ...more,
});
