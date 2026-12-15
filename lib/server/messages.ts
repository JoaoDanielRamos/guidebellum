import "server-only";

import { sql } from "drizzle-orm";

import { maskEmail } from "../accounts/rules.ts";
import {
  HOURLY_CAP,
  NOTICES_DAILY,
  SIGNED_OUT_HOURLY,
  type Topic,
} from "../site/contact-rules.ts";
import { newId } from "../strategies/rules.ts";
import type { Database } from "./db/index.ts";

/** A database, or a transaction on one. */
type Handle = Pick<Database, "execute">;

/** How many times a new id is drawn before giving up. */
const ID_TRIES = 5;

/** What the contact box hands over, once its words were checked. */
export type NewMessage = {
  /** Whose it is, when it was sent signed in. */
  userId: string | null;
  /** Where the answer goes. */
  email: string;
  topic: Topic;
  body: string;
};

/** Who messages are counted for: a player, or the address a visitor typed. */
type Sender = { userId: string } | { email: string };

/**
 * How many messages a sender has sent in the last hour. A visitor is told
 * apart by the address they typed, whatever its capitals, and a player's
 * own are not counted with a visitor's of the same address.
 */
export async function recentCount(
  handle: Handle,
  sender: Sender,
): Promise<number> {
  const theirs =
    "userId" in sender
      ? sql`user_id = ${sender.userId}`
      : sql`user_id is null and lower(email) = lower(${sender.email})`;
  const [found] = await handle.execute<{ count: number }>(sql`
    select count(*)::int as count from messages
    where ${theirs} and created_at > now() - interval '1 hour'
  `);

  return found?.count ?? 0;
}

type Limits = {
  /** The most one sender sends in an hour. */
  cap?: number;
  /** The most all visitors who are not signed in send in an hour. */
  signedOutCap?: number;
  /** The most messages in a day that a notice goes out for. */
  noticeCap?: number;
  makeId?: () => string;
};

/** A message that was stored, or whose cap kept it out. */
export type Stored =
  { id: string; notify: boolean } | { refused: "sender" | "visitors" };

/**
 * Stores a message and answers with its id, and with whether the day still
 * has a notice left for it. A message is refused when its sender has
 * reached the hour's cap, or when the visitors who are not signed in have
 * reached theirs together.
 *
 * A sender's messages go one at a time, so that several sent in the same
 * moment cannot all slip in under the cap: a player's row is held, and for
 * visitors one lock that they all share.
 */
export function insertMessage(
  database: Database,
  message: NewMessage,
  {
    cap = HOURLY_CAP,
    signedOutCap = SIGNED_OUT_HOURLY,
    noticeCap = NOTICES_DAILY,
    makeId = newId,
  }: Limits = {},
): Promise<Stored> {
  return database.transaction(async (tx) => {
    if (message.userId === null) {
      await tx.execute(sql`
        select pg_advisory_xact_lock(hashtext('contact box, signed out'))
      `);

      const [visitors] = await tx.execute<{ count: number }>(sql`
        select count(*)::int as count from messages
        where user_id is null and created_at > now() - interval '1 hour'
      `);
      if ((visitors?.count ?? 0) >= signedOutCap) {
        return { refused: "visitors" };
      }
      if ((await recentCount(tx, { email: message.email })) >= cap) {
        return { refused: "sender" };
      }
    } else {
      const [sender] = await tx.execute(sql`
        select 1 from users where id = ${message.userId} for update
      `);
      // An account that is gone sends nothing more.
      if (!sender) return { refused: "sender" };
      if ((await recentCount(tx, { userId: message.userId })) >= cap) {
        return { refused: "sender" };
      }
    }

    const [day] = await tx.execute<{ count: number }>(sql`
      select count(*)::int as count from messages
      where created_at > now() - interval '24 hours'
    `);

    for (let tries = 0; tries < ID_TRIES; tries += 1) {
      const id = makeId();
      const made = await tx.execute(sql`
        insert into messages (id, user_id, email, topic, body)
        values (
          ${id}, ${message.userId}, ${message.email}, ${message.topic},
          ${message.body}
        )
        on conflict (id) do nothing
        returning id
      `);
      if (made.length > 0) return { id, notify: (day?.count ?? 0) < noticeCap };
    }

    throw new Error("No free id for a new message.");
  });
}

/** A message as the Admin page lists it. The sender's address is never in full. */
export type ListedMessage = {
  id: string;
  topic: Topic;
  body: string;
  createdAt: string;
  /** When a reply was sent, if one was. */
  answeredAt: string | null;
  /** Where the answer goes, as `k•••@proton.me`. */
  email: string;
  /** Whether that address is the sender's own. See `PROVEN`. */
  proven: boolean;
  /** The player who sent it, when it was sent signed in. */
  sender: {
    username: string;
    displayUsername: string;
    verified: boolean;
  } | null;
};

/**
 * Whether the address a message is answered at is known to be its sender's:
 * it was sent signed in, and it is the account's address, which the account
 * confirmed. Anything else is only what somebody typed, and may be the
 * address of a person who never wrote. For a join of `messages m` to
 * `users u`.
 */
const PROVEN = sql`(
  u.id is not null and u.email_verified and lower(u.email) = lower(m.email)
)`;

const told = (column: string) =>
  sql.raw(
    `to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`,
  );

/**
 * Every message there is, for the site's owner: the requests for the badge
 * first, and the newest first among each kind.
 */
export async function listMessages(
  database: Database,
): Promise<ListedMessage[]> {
  const found = await database.execute<{
    id: string;
    topic: Topic;
    body: string;
    created_at: string;
    answered_at: string | null;
    email: string;
    proven: boolean;
    username: string | null;
    display_username: string | null;
    verified: boolean;
  }>(sql`
    select m.id, m.topic, m.body, m.email, ${PROVEN} as proven,
           ${told("m.created_at")} as created_at,
           ${told("m.answered_at")} as answered_at,
           u.username, u.display_username,
           u.verified_at is not null as verified
    from messages m
    left join users u on u.id = m.user_id
    order by (m.topic = 'verified') desc, m.created_at desc, m.id
  `);

  return found.map((row) => ({
    id: row.id,
    topic: row.topic,
    body: row.body,
    createdAt: row.created_at,
    answeredAt: row.answered_at,
    email: maskEmail(row.email),
    proven: row.proven,
    sender:
      row.username === null
        ? null
        : {
            username: row.username,
            displayUsername: row.display_username ?? row.username,
            verified: row.verified,
          },
  }));
}

/** A message as the reply to it needs it. */
export type MessageToAnswer = {
  /** Where the answer goes, in full. It is for sending that one email. */
  email: string;
  /** Whether that address is the sender's own. See `PROVEN`. */
  proven: boolean;
  topic: Topic;
  body: string;
  /** The sender's name as they typed it, when it was sent signed in. */
  username: string | null;
};

/**
 * A message with the address its answer goes to, for sending the reply. The
 * address goes nowhere else.
 */
export async function messageToAnswer(
  database: Database,
  id: string,
): Promise<MessageToAnswer | undefined> {
  const [found] = await database.execute<MessageToAnswer>(sql`
    select m.email, ${PROVEN} as proven, m.topic, m.body,
           coalesce(u.display_username, u.username) as username
    from messages m
    left join users u on u.id = m.user_id
    where m.id = ${id}
  `);

  return found
    ? {
        email: found.email,
        topic: found.topic,
        body: found.body,
        username: found.username,
        proven: found.proven,
      }
    : undefined;
}

/** Notes that a message was answered. It says whether there was such a message. */
export async function markAnswered(
  database: Database,
  id: string,
): Promise<boolean> {
  const marked = await database.execute(sql`
    update messages set answered_at = now() where id = ${id} returning id
  `);

  return marked.length > 0;
}

/** Deletes a message. It says whether there was one to delete. */
export async function deleteMessageRow(
  database: Database,
  id: string,
): Promise<boolean> {
  const gone = await database.execute(sql`
    delete from messages where id = ${id} returning id
  `);

  return gone.length > 0;
}
