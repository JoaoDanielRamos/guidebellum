"use client";

import Link from "next/link";
import { useState } from "react";
import {
  deleteMessage,
  replyToMessage,
  setVerified,
} from "@/app/admin/actions";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { SaidLine, useOwnerAction } from "@/components/admin-action";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Frame, frameStyles } from "@/components/ui/frame";
import { TextArea } from "@/components/ui/text-area";
import { TimeAgo } from "@/components/ui/time-ago";
import type { ListedMessage } from "@/lib/server/messages";
import { MESSAGE_MAX, type Topic } from "@/lib/site/contact-rules";
import { lengthOf } from "@/lib/strategies/rules";

const TOPICS: Record<Topic, string> = {
  verified: "Verified badge",
  other: "Something else",
};

const TAG =
  "border px-1.5 py-0.5 font-display text-[0.6rem] tracking-wider uppercase";

type AdminMessagesProps = {
  /** Badge requests first, then the newest first. Addresses come masked. */
  messages: ListedMessage[];
  /** The address replies go out from. */
  from: string;
};

/**
 * The messages from the contact box. A reply goes out from the site's own
 * address, so neither side learns the other's.
 */
export function AdminMessages({ messages, from }: AdminMessagesProps) {
  const { busy, said, run, forget } = useOwnerAction();
  const [replyingTo, setReplyingTo] = useState<string>();
  const [draft, setDraft] = useState("");
  const [deleting, setDeleting] = useState<string>();

  async function send(id: string) {
    if (await run(id, () => replyToMessage(id, draft), "Reply sent.")) {
      setReplyingTo(undefined);
      setDraft("");
    }
  }

  async function remove(id: string) {
    if (await run("list", () => deleteMessage(id), "Message deleted.")) {
      setDeleting(undefined);
    }
  }

  const above = said?.at === "list" && !said.wrong ? said : undefined;

  return (
    <div className="space-y-4">
      <SaidLine said={above} />
      {messages.length === 0 && (
        <Frame className="p-6">
          <p className="text-lg">No messages.</p>
        </Frame>
      )}

      {messages.map(
        ({ id, topic, body, createdAt, answeredAt, ...message }) => {
          const { sender } = message;
          const who = sender?.displayUsername ?? message.email;

          return (
            <article key={id} className={`${frameStyles()} p-5`}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {sender ? (
                  <span className="flex items-center gap-2">
                    <Link
                      href={`/players/${sender.displayUsername}`}
                      prefetch={false}
                      className="text-lg text-sky underline-offset-4 hover:underline"
                    >
                      {sender.displayUsername}
                    </Link>
                    {sender.verified && <VerifiedBadge />}
                  </span>
                ) : (
                  <>
                    <span className="text-lg text-white">{message.email}</span>
                    <span className="text-sm text-text-dim">signed out</span>
                  </>
                )}
                <span
                  className={`${TAG} ${
                    topic === "verified"
                      ? "border-edge-bright/60 text-ice"
                      : "border-edge text-text-dim"
                  }`}
                >
                  {TOPICS[topic]}
                </span>
                <TimeAgo
                  at={createdAt}
                  className="ml-auto text-base text-text-dim"
                />
              </div>
              <p className="mt-2 text-lg break-words whitespace-pre-line text-text">
                {body}
              </p>
              {answeredAt && (
                <p className="mt-2 text-base text-text-dim">
                  Answered <TimeAgo at={answeredAt} />. Delete it once you are
                  done with it.
                </p>
              )}

              {replyingTo === id ? (
                <div className="mt-4 space-y-3 border-t border-edge/50 pt-4">
                  <TextArea
                    label={`Reply to ${who}, sent from ${from}`}
                    name="reply"
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      forget();
                    }}
                    counter={{ value: lengthOf(draft), max: MESSAGE_MAX }}
                    hint={
                      message.proven
                        ? undefined
                        : "Nobody confirmed this address, so the reply goes without their message under it."
                    }
                    error={
                      said?.at === id && said.wrong ? said.words : undefined
                    }
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      kind="secondary"
                      onClick={() => {
                        setReplyingTo(undefined);
                        forget();
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      kind="main"
                      disabled={busy}
                      onClick={() => send(id)}
                    >
                      Send Reply
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {topic === "verified" && sender && !sender.verified && (
                      <Button
                        kind="main"
                        disabled={busy}
                        onClick={() =>
                          run(
                            id,
                            () => setVerified(sender.username, true),
                            `${sender.displayUsername} has the badge now.`,
                          )
                        }
                      >
                        Verify {sender.displayUsername}
                      </Button>
                    )}
                    <Button
                      kind="secondary"
                      onClick={() => {
                        setReplyingTo(id);
                        setDraft("");
                        forget();
                      }}
                    >
                      {answeredAt ? "Reply Again" : "Reply"}
                    </Button>
                    <Button kind="danger" onClick={() => setDeleting(id)}>
                      Delete
                    </Button>
                  </div>
                  <SaidLine
                    said={said?.at === id ? said : undefined}
                    className="mt-3"
                  />
                </>
              )}
            </article>
          );
        },
      )}

      <Dialog
        title="Delete This Message?"
        tone="danger"
        open={deleting !== undefined}
        onClose={() => setDeleting(undefined)}
      >
        <p className="mt-2 text-lg">It goes for good. This cannot be undone.</p>
        <SaidLine
          said={said?.at === "list" && said.wrong ? said : undefined}
          className="mt-4"
        />
        <div className="mt-6 flex justify-end gap-2">
          <Button kind="secondary" onClick={() => setDeleting(undefined)}>
            Cancel
          </Button>
          <Button
            kind="danger"
            disabled={busy}
            onClick={() => deleting && remove(deleting)}
          >
            Delete Forever
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
