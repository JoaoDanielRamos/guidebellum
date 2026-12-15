import "server-only";

import { SERVICES, type Service } from "../accounts/rules.ts";
import { missingEnv, type EnvName } from "./env-check.ts";

/** A setting's value. A missing one stops the request and says which. */
export function env(name: EnvName): string {
  if (missingEnv([name], process.env).length > 0) {
    throw new Error(
      `Missing ${name}. Set it in .env.local, or in Vercel for this environment.`,
    );
  }

  return process.env[name]!;
}

const pair = (clientId?: string, clientSecret?: string) =>
  clientId?.trim() && clientSecret?.trim()
    ? { clientId: clientId.trim(), clientSecret: clientSecret.trim() }
    : undefined;

/**
 * The two settings a service gave this site for signing its players in, or
 * nothing while either is missing. A deployment without them leaves that
 * service out, and every other way in goes on working.
 */
export function serviceKeys(service: Service) {
  const { DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET } = process.env;
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;
  const keys: Record<Service, ReturnType<typeof pair>> = {
    discord: pair(DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET),
    google: pair(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET),
  };

  return keys[service];
}

/** The services this deployment can sign a player in through. */
export function servicesSetUp(): Service[] {
  return SERVICES.filter((service) => serviceKeys(service) !== undefined);
}
