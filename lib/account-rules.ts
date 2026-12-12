/**
 * The rules an account is held to, in one place for the forms and the server
 * alike: what a username and a password may be, where a sign-in may send the
 * player back to, and how an email is written for a player who has none or
 * who should see only a hint of their own.
 */

/** Names no player may take, whatever the capitals. */
export const RESERVED: readonly string[] = [
  "admin",
  "administrator",
  "mod",
  "moderator",
  "staff",
  "support",
  "help",
  "official",
  "system",
  "root",
  "guidebellum",
  "mechabellum",
  "gameriver",
  "dreamhaven",
  "steam",
  "discord",
  "google",
  "anonymous",
  "deleted",
  "null",
  "undefined",
  "me",
  "you",
  "account",
  "settings",
  "api",
  "www",
  "strategies",
  "players",
  "board",
  "sign-in",
  "sign-up",
  "welcome",
  "privacy",
];

export const USERNAME = { min: 3, max: 20, pattern: /^[A-Za-z0-9_-]+$/ };

export const PASSWORD_MIN = 8;

/** Said of a password found on the public list of leaked ones. */
export const PASSWORD_LEAKED =
  "That password is on a list of leaked passwords. Choose another one.";

/** The sign-in library's code for refusing such a password. */
export const LEAKED_CODE = "PASSWORD_COMPROMISED";

/** What is wrong with a username, in words for the form, or nothing. */
export function usernameProblem(name: string): string | undefined {
  if (name.length < USERNAME.min || name.length > USERNAME.max) {
    return `${USERNAME.min} to ${USERNAME.max} characters.`;
  }
  if (!USERNAME.pattern.test(name)) return "Letters, numbers, _ and - only.";
  if (RESERVED.includes(name.toLowerCase())) return "That name is reserved.";
}

/** Said of a username someone else has. */
export const USERNAME_TAKEN =
  "That username is taken. Names count as the same whatever the capitals.";

/** How many days a username stays once it was picked or changed. */
export const USERNAME_HOLD_DAYS = 15;

const DAY = 24 * 60 * 60 * 1000;

/**
 * Until when a username stays as it is, or nothing when it may be changed
 * now. The days count from when the name was picked: the day the account
 * was made, or the last change.
 */
export function usernameHeldUntil(
  pickedAt: Date | string,
  now = Date.now(),
): Date | undefined {
  const until = new Date(pickedAt).getTime() + USERNAME_HOLD_DAYS * DAY;
  return until > now ? new Date(until) : undefined;
}

/**
 * Said to a player whose username cannot be changed yet. A part of a day
 * counts as a day, so the wait is never said shorter than it is.
 */
export function usernameHeld(until: Date, now = Date.now()): string {
  const days = Math.max(1, Math.ceil((until.getTime() - now) / DAY));
  return `You can change your username in ${days} ${days === 1 ? "day" : "days"}.`;
}

/** Said when the new username is the one the player has. */
export const USERNAME_SAME = "That is your username already.";

/** Said to a player with the Verified badge who asks for another username. */
export const USERNAME_VERIFIED =
  "A verified username stays as it is. Write to us to change it.";

/** What is wrong with a password, or nothing. */
export function passwordProblem(password: string): string | undefined {
  if (password.length < PASSWORD_MIN) {
    return `At least ${PASSWORD_MIN} characters.`;
  }
}

/** What is wrong with a password typed twice, or nothing. */
export function passwordsProblem(
  password: string,
  confirm: string,
): string | undefined {
  return (
    passwordProblem(password) ??
    (password === confirm ? undefined : "The passwords don't match.")
  );
}

// Any origin will do: a path that stays on the site keeps it.
const HERE = "https://site.invalid";

/** Whether a path is one of the site's own and nothing a browser reads otherwise. */
function onSite(path: string): boolean {
  // A browser reads a backslash as a slash and drops tabs and line breaks, so
  // `/\evil.com` and `/<tab>/evil.com` both leave the site.
  if (!/^\/(?!\/)[^\\\p{Cc}]*$/u.test(path)) return false;
  try {
    return new URL(path, HERE).origin === HERE;
  } catch {
    return false;
  }
}

/**
 * Where a sign-in sends the player back to: the path it was given when that
 * is a path of this site, and the home page when it is anything else. The
 * path is also checked once decoded, in case something on the way decodes it.
 */
export function safeNext(next: string | null | undefined): string {
  if (!next) return "/";
  let decoded: string;
  try {
    decoded = decodeURIComponent(next);
  } catch {
    return "/";
  }
  return onSite(next) && onSite(decoded) ? next : "/";
}

/** A page's address with the path to go back to afterwards, when there is one. */
export function withNext(path: string, next: string): string {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}

/** Where the link in a confirmation email lands, having worked or not. */
export const CONFIRM_LANDING = "/check-your-email?confirmed=1";

/** The cookie that says a browser is signed in, and nothing more. */
export const HINT_COOKIE = "gb_signed_in";

/** The services a player can sign in through, besides an email and a password. */
export const SERVICES = ["discord", "google", "steam"] as const;

export type Service = (typeof SERVICES)[number];

export const SERVICE_NAMES: Record<Service, string> = {
  discord: "Discord",
  google: "Google",
  steam: "Steam",
};

/**
 * Where a trip to Steam starts. It answers by sending the browser on, so a
 * link to it is a plain one, followed with a page load.
 */
export const STEAM_SIGN_IN = "/api/auth/steam/sign-in";

export function isService(value: unknown): value is Service {
  return SERVICES.some((service) => service === value);
}

/**
 * A sign-in through a service ends on a page loaded anew. Its address says
 * which service it was, so that the sign-in can be counted, and the mark is
 * taken out of the address at once.
 */
const VIA = "via";

/** A path of the site with the mark of the service a sign-in came through. */
export function withVia(path: string, service: Service): string {
  const hashAt = path.indexOf("#");
  const page = hashAt < 0 ? path : path.slice(0, hashAt);
  const hash = hashAt < 0 ? "" : path.slice(hashAt);

  return `${page}${page.includes("?") ? "&" : "?"}${VIA}=${service}${hash}`;
}

/**
 * The mark in what follows the "?" of an address, and the same without it.
 * Everything else is left as it was written.
 */
export function takeVia(search: string): {
  service: Service | undefined;
  search: string;
} {
  const found = new RegExp(`([?&])${VIA}=([^&]*)(&|$)`).exec(search);
  if (!found) return { service: undefined, search };

  const [whole, lead, value, tail] = found;
  return {
    service: isService(value) ? value : undefined,
    search: search.replace(whole, tail ? lead : ""),
  };
}

const PLACEHOLDER_DOMAIN = "users.guidebellum.invalid";

/** Steam gives no email, so its accounts get an address no mail can reach. */
export function placeholderEmail(steamId: string): string {
  return `steam-${steamId}@${PLACEHOLDER_DOMAIN}`;
}

export function isPlaceholderEmail(email: string): boolean {
  const [name, domain, ...rest] = email.toLowerCase().split("@");
  return (
    rest.length === 0 &&
    domain === PLACEHOLDER_DOMAIN &&
    /^steam-\d+$/.test(name)
  );
}

/**
 * Whether an address is in the domain kept for those placeholders. Nobody
 * signs up with one: it would take the place of the Steam account it names,
 * whose player could then never sign in.
 */
export function atPlaceholderDomain(email: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${PLACEHOLDER_DOMAIN}`);
}

/** An email as its owner is shown it: `v•••@gmail.com`. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  return at < 1 ? "•••" : `${email[0]}•••${email.slice(at)}`;
}

/**
 * Whether an account may take another way in: a Discord or Google sign-in
 * linking itself to the account that already has its email, or its player
 * connecting a service. Never an unconfirmed one: whoever made that account
 * has not shown the address is theirs, and a way in they add would outlast
 * the owner of the address taking the account back with a new password.
 */
export function mayAutoLink(existing: { emailVerified: boolean }): boolean {
  return existing.emailVerified;
}

/** How old a sign-in may be when the ways in to its account are changed. */
const RECENT_SIGN_IN = 24 * 60 * 60 * 1000;

/**
 * Whether a sign-in is a day old at most. Adding or removing a way in to an
 * account asks for that, so that a browser left signed in somewhere is not
 * enough to keep the account for good.
 */
export function isRecentSignIn(
  signedInAt: Date | string,
  now = Date.now(),
): boolean {
  return now - new Date(signedInAt).getTime() < RECENT_SIGN_IN;
}

/** Said when a sign-in is too old for what was asked. */
export const NOT_RECENT =
  "For this, sign out and sign in again first, then come back here.";

/**
 * What to tell a player whose trip to a service ended without what they went
 * for, from the code the trip came back with and the service it was to. A
 * player who backed out there is told nothing.
 */
export function serviceProblem(
  code: string,
  tried: string | null | undefined,
): string | undefined {
  const service = isService(tried)
    ? tried
    : code.startsWith("steam_")
      ? "steam"
      : undefined;
  const name = service ? SERVICE_NAMES[service] : "that service";

  switch (code) {
    case "access_denied":
    case "steam_cancelled":
      return undefined;
    case "account_not_linked":
      return `An account here already uses that email, and ${name} is not connected to it. Sign in with that account's password, or reset it, then connect ${name} on the Account page.`;
    case "email_not_confirmed_there":
      return `Your email at ${name} is not confirmed. Confirm it there, then try again.`;
    case "email_not_found":
      return `${name} gave no email address. Add one to your account there, or sign up here with an email.`;
    case "confirm_first":
    case "email_not_confirmed":
      return "Confirm your email first. An account takes another way to sign in only once its email is confirmed.";
    case "steam_taken":
    case "account_already_linked_to_different_user":
      return `That ${name} account is connected to another account here.`;
    case "steam_already":
      return "A Steam account is connected already. Disconnect it to connect another.";
    case "unable_to_link_account":
      return `${name} could not be connected. If your email there is not confirmed, confirm it and try again.`;
    case "steam_unreachable":
      return "Steam did not answer. Try again in a moment.";
    case "not_recent":
      return NOT_RECENT;
    default:
      return `That did not go through with ${name}. Try again.`;
  }
}
