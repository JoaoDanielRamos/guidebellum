import "server-only";

import { SERVICES, type Service } from "../accounts/rules.ts";

/** The settings the site cannot do without. */
type EnvName =
  | "POSTGRES_URL"
  | "BETTER_AUTH_SECRET"
  | "BETTER_AUTH_URL"
  | "RESEND_API_KEY"
  | "EMAIL_FROM";

/** A setting's value. A missing one stops the request and says which. */
export function env(name: EnvName): string {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new Error(
      `Missing ${name}. Set it in .env.local, or in Vercel for this environment.`,
    );
  }

  return value;
}

/**
 * The two settings a service gave this site for signing its players in, as
 * `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` are Discord's, or nothing
 * while either is missing. A deployment without them leaves that service out,
 * and every other way in goes on working.
 */
export function serviceKeys(service: Service) {
  const setting = (key: "ID" | "SECRET") =>
    process.env[`${service.toUpperCase()}_CLIENT_${key}`]?.trim();
  const clientId = setting("ID");
  const clientSecret = setting("SECRET");

  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

/** The services this deployment can sign a player in through. */
export function servicesSetUp(): Service[] {
  return SERVICES.filter((service) => serviceKeys(service) !== undefined);
}
