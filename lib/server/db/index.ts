import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "../env.ts";
import * as schema from "./schema.ts";

/**
 * The site reaches the database through the host's pooler, which lends a
 * connection for one statement or one transaction at a time. That rules out
 * prepared statements, which belong to a connection. Each running copy of
 * the site keeps its own few connections and lets idle ones go.
 */
const open = () =>
  postgres(env("POSTGRES_URL"), {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });

// A dev server loads this file again on every change. Its connections are
// kept from one load to the next, so that they do not pile up.
const kept = globalThis as { guidebellumDb?: ReturnType<typeof open> };
const client = kept.guidebellumDb ?? open();
if (process.env.NODE_ENV !== "production") kept.guidebellumDb = client;

export const db = drizzle(client, { schema });

/** The database as the site's code holds it, or a test's own. */
export type Database = typeof db;

/** The database, or one transaction on it. */
export type Handle = Pick<Database, "execute">;
