import { atPlaceholderDomain } from "./account-rules.ts";
import { cleanDescription, lengthOf } from "./strategy-rules.ts";

/** What a message to the site is about: the Verified badge, or anything else. */
export const TOPICS = ["verified", "other"] as const;

export type Topic = (typeof TOPICS)[number];

export function isTopic(value: unknown): value is Topic {
  return TOPICS.some((topic) => topic === value);
}

/** How long a message can be, in characters. */
export const MESSAGE_MAX = 2000;

/** The most messages one player, or one address, sends in an hour. */
export const HOURLY_CAP = 3;

/**
 * The most messages the site takes in an hour from visitors who are not
 * signed in, all of them together. One sender can name any address, so the
 * cap above does not hold a program that fills the box in.
 */
export const SIGNED_OUT_HOURLY = 30;

/**
 * The most messages in a day that the site's owner is sent a notice of.
 * The notices share a daily allowance with the emails that confirm an
 * account, and must not use it up. Every message is on the Admin page.
 */
export const NOTICES_DAILY = 20;

/** Said when a sender has reached the hour's cap. */
export const TOO_MANY_MESSAGES = `You've sent ${HOURLY_CAP} messages in the last hour. Try again later.`;

/** The longest an email address can be. */
const EMAIL_MAX = 254;

/**
 * Whether a text is shaped like an email address someone could be answered
 * at. An address kept for Steam accounts is not one: no mail reaches it.
 */
export function looksLikeEmail(text: string): boolean {
  return (
    text.length <= EMAIL_MAX &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) &&
    !atPlaceholderDomain(text)
  );
}

type Checked =
  | { ok: true; body: string; email?: string }
  | { ok: false; field: "body" | "email"; message: string };

/**
 * A message as it is stored, or why it is not: its body trimmed, 1 to 2,000
 * characters long, and the address to answer at, when one has to be typed.
 * What a browser sends is not known to be text at all.
 */
export function checkMessage(
  input: { body?: unknown; email?: unknown } | null | undefined,
  { needsEmail }: { needsEmail: boolean },
): Checked {
  let email: string | undefined;

  if (needsEmail) {
    email = typeof input?.email === "string" ? input.email.trim() : "";
    if (!looksLikeEmail(email)) {
      return {
        ok: false,
        field: "email",
        message: "That is not an email address.",
      };
    }
  }

  const body =
    typeof input?.body === "string" ? cleanDescription(input.body) : "";
  if (body === "") {
    return { ok: false, field: "body", message: "Write your message first." };
  }
  if (lengthOf(body) > MESSAGE_MAX) {
    return {
      ok: false,
      field: "body",
      message: `Up to ${MESSAGE_MAX.toLocaleString("en-US")} characters.`,
    };
  }

  return { ok: true, body, email };
}
