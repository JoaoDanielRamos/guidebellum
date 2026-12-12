"use server";

import { isPlaceholderEmail, maskEmail } from "@/lib/account-rules";
import {
  checkMessage,
  isTopic,
  TOO_MANY_MESSAGES,
  type Topic,
} from "@/lib/contact-rules";
import { siteAddress } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { contactNotice, sendEmail } from "@/lib/server/email";
import { failed } from "@/lib/server/log";
import { insertMessage, type Stored } from "@/lib/server/messages";
import { currentUser, type SessionUser } from "@/lib/server/session";

/** Why a message was not taken, and which of the form's fields it is about. */
type Refused = { error: string; field?: "email" | "body" };

const NOT_SENDING: Refused = {
  error: "Sending is not working right now. Try again in a moment.",
};

/**
 * Takes a message from the contact box: stores it for the site's owner to
 * read on the Admin page, and sends the owner a short notice of it. The
 * answer is the same whether or not the notice went out, and says where
 * the reply will come, with the address masked.
 *
 * Everything is checked here, whatever the form did. Asking for the badge
 * needs an account to give it to. A signed-in player is answered at their
 * account's address, and anyone else at the one they type. `website` is a
 * field no person sees: what fills it in is told all went well, and
 * nothing is kept.
 */
export async function sendContactMessage(input: {
  topic: Topic;
  body: string;
  email?: string;
  website?: string;
}): Promise<{ ok: true; to: string } | Refused> {
  if (input?.website) return { ok: true, to: maskEmail("") };
  if (!isTopic(input?.topic)) return NOT_SENDING;

  let user: SessionUser | null;
  try {
    user = await currentUser();
  } catch (error) {
    failed("Reading who sends a message", error);
    return NOT_SENDING;
  }
  if (input.topic === "verified" && !user) {
    return { error: "Sign in first, so we know which account it's for." };
  }

  // A Steam account has no address of its own, so one is typed for it too.
  const known =
    user && !isPlaceholderEmail(user.email) ? user.email : undefined;
  const checked = checkMessage(input, { needsEmail: !known });
  if (!checked.ok) return { error: checked.message, field: checked.field };
  const email = known ?? checked.email ?? "";

  let stored: Stored;
  try {
    stored = await insertMessage(db, {
      userId: user?.id ?? null,
      email,
      topic: input.topic,
      body: checked.body,
    });
  } catch (error) {
    failed("Storing a message", error);
    return NOT_SENDING;
  }
  if ("refused" in stored) {
    return {
      error:
        stored.refused === "sender"
          ? TOO_MANY_MESSAGES
          : "The contact box has had a lot of messages. Try again later.",
    };
  }

  // The owner's address is a setting of the host, and goes no further.
  const owner = process.env.OWNER_EMAIL?.trim();
  if (stored.notify && owner) {
    await sendEmail({
      to: owner,
      ...contactNotice(
        { topic: input.topic, from: user?.displayUsername ?? null },
        `${siteAddress()}/admin`,
      ),
    });
  }

  return { ok: true, to: maskEmail(email) };
}
