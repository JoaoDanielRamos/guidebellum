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

/** What is wrong with a username, in words for the form, or nothing. */
export function usernameProblem(name: string): string | undefined {
  if (name.length < USERNAME.min || name.length > USERNAME.max) {
    return `${USERNAME.min} to ${USERNAME.max} characters.`;
  }
  if (!USERNAME.pattern.test(name)) return "Letters, numbers, _ and - only.";
  if (RESERVED.includes(name.toLowerCase())) return "That name is reserved.";
}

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

/** The cookie that says a browser is signed in, and nothing more. */
/** A page's address with the path to go back to afterwards, when there is one. */
export function withNext(path: string, next: string): string {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}

/** Where the link in a confirmation email lands, having worked or not. */
export const CONFIRM_LANDING = "/check-your-email?confirmed=1";

export const HINT_COOKIE = "gb_signed_in";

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

/** An email as its owner is shown it: `v•••@gmail.com`. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  return at < 1 ? "•••" : `${email[0]}•••${email.slice(at)}`;
}

/**
 * Whether a Discord or Google sign-in may link itself to the account that
 * already has its email. Never to an unconfirmed one: whoever made that
 * account has not shown the address is theirs.
 */
export function mayAutoLink(existing: { emailVerified: boolean }): boolean {
  return existing.emailVerified;
}
