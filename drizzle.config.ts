import { existsSync } from "node:fs";

import { defineConfig } from "drizzle-kit";

// This runs before the build, which would read the file by itself. On the
// host there is no file, and the settings are already in the environment.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const url = process.env.POSTGRES_URL_NON_POOLING;

// Writing a migration reads only the schema. Everything else opens the
// database, over the address that keeps one connection for the whole run:
// a migration is more than the pooler's one transaction at a time.
if (!url && !process.argv.includes("generate")) {
  throw new Error(
    "Missing POSTGRES_URL_NON_POOLING. Set it in .env.local, or in Vercel for this environment.",
  );
}

export default defineConfig({
  schema: "./lib/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: url ?? "" },
});
