import "server-only";

import { Resend } from "resend";

import { CONFIRM_LINK, RESET_LINK } from "../accounts/rules.ts";
import type { Topic } from "../site/contact-rules.ts";
import { SITE_URL } from "../site/site.ts";
import { env } from "./env.ts";

export type Email = { subject: string; text: string; html: string };

let client: Resend | undefined;

/** Why an email did not go, in words that never hold an address. */
function reason(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";

  // A missing setting says which one. Any other message may quote the
  // address the email was for, so only its kind is kept.
  return error.message.startsWith("Missing ") ? error.message : error.name;
}

/**
 * Sends one email and says whether it went. It never throws: a sign-up or a
 * password reset must not fail because its email did. What it logs names the
 * player by id, never by address.
 */
export async function sendEmail({
  to,
  userId,
  subject,
  text,
  html,
}: Email & { to: string; userId?: string }): Promise<boolean> {
  try {
    const from = env("EMAIL_FROM");
    client ??= new Resend(env("RESEND_API_KEY"));

    const { error } = await client.emails.send({
      from,
      to,
      subject,
      text,
      html,
    });
    if (!error) return true;

    console.error("An email was not sent.", {
      subject,
      userId,
      reason: error.name,
    });
  } catch (error) {
    console.error("An email was not sent.", {
      subject,
      userId,
      reason: reason(error),
    });
  }

  return false;
}

const escaped = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Words with the lines they were written in. */
const inLines = (text: string) => escaped(text).replace(/\n/g, "<br>");

type Paragraph = string | { link: string } | { quote: string };

/**
 * An email of a few plain paragraphs, any of which may be a link, or words
 * of someone else's set apart as a quote.
 */
function written(subject: string, paragraphs: Paragraph[]): Email {
  return {
    subject,
    text: paragraphs
      .map((paragraph) => {
        if (typeof paragraph === "string") return paragraph;
        return "link" in paragraph
          ? paragraph.link
          : paragraph.quote.replace(/^/gm, "> ");
      })
      .join("\n\n"),
    html: paragraphs
      .map((paragraph) => {
        if (typeof paragraph === "string")
          return `<p>${inLines(paragraph)}</p>`;
        return "link" in paragraph
          ? `<p><a href="${escaped(paragraph.link)}">${escaped(paragraph.link)}</a></p>`
          : `<blockquote>${inLines(paragraph.quote)}</blockquote>`;
      })
      .join("\n"),
  };
}

/** Sent when an account is made with an email address. */
export function confirmEmail(url: string): Email {
  return written("Confirm your email for Guidebellum", [
    "Someone made a Guidebellum account with this email address. If it was you, open this link to confirm the address is yours:",
    { link: url },
    `The link works for ${CONFIRM_LINK.words}. If it was not you, ignore this email.`,
  ]);
}

/** Sent when a player asks for a new password. */
export function resetPassword(url: string): Email {
  return written("Reset your Guidebellum password", [
    "Someone asked for a new password for the Guidebellum account with this email address. If it was you, open this link to choose one:",
    { link: url },
    `The link works for ${RESET_LINK.inEmail}. If it was not you, ignore this email and your password stays as it is.`,
  ]);
}

/** Sent once an account is gone. */
export function accountDeleted(): Email {
  return written("Your Guidebellum account was deleted", [
    "Your Guidebellum account was deleted, with its strategies and its votes. Nothing of it is kept.",
    "If you did not ask for this, tell us through the contact box:",
    { link: `${SITE_URL}/contact` },
  ]);
}

/**
 * Sent to the site's owner when a message comes in through the contact box.
 * It says that there is one and where to read it, and holds neither the
 * message nor the address of whoever sent it. `from` is a player's name.
 */
export function contactNotice(
  message: { topic: Topic; from: string | null },
  adminUrl: string,
): Email {
  const who = message.from ?? "A visitor";

  return written("New message on Guidebellum", [
    message.topic === "verified"
      ? `${who} asked for the Verified badge.`
      : `${who} sent a message through the contact box.`,
    "Read and answer it on the Admin page:",
    { link: adminUrl },
  ]);
}

/**
 * The owner's answer to a message from the contact box. It goes out from
 * the site's own address, which takes no mail, so it says how to write
 * back.
 *
 * The message it answers is quoted under it only when `quoted` hands it
 * over, which is when the address is known to be the sender's own. An
 * address that somebody only typed may belong to a person who never wrote,
 * and the site does not carry a stranger's words to them: that email says
 * where it comes from instead.
 */
export function reply(answer: string, quoted: string | null): Email {
  return written("An answer from Guidebellum", [
    answer,
    ...(quoted === null
      ? [
          "This answers a message sent through the Guidebellum contact box, which gave this address for the answer. If it was not you, ignore this email.",
        ]
      : ["You wrote:", { quote: quoted }]),
    "This address takes no replies. To write back, use the contact box:",
    { link: `${SITE_URL}/contact` },
  ]);
}
