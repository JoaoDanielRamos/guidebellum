import "server-only";

import { missingEnv, type EnvName } from "../env-check.ts";

/** A setting's value. A missing one stops the request and says which. */
export function env(name: EnvName): string {
  if (missingEnv([name], process.env).length > 0) {
    throw new Error(
      `Missing ${name}. Set it in .env.local, or in Vercel for this environment.`,
    );
  }

  return process.env[name]!;
}
