"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import {
  deleteUserAsOwner,
  refreshPages,
  setVerified,
} from "@/app/admin/actions";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { SaidLine, useOwnerAction } from "@/components/admin-action";
import { Button, buttonStyles } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Frame } from "@/components/ui/frame";
import { TextField } from "@/components/ui/text-field";
import type { FoundPlayer } from "@/lib/server/users";

const MONTH = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const AND = new Intl.ListFormat("en", { type: "conjunction" });

/** The ways in to an account, as the sign-ins are kept, in words. */
const WAYS: Record<string, string> = {
  credential: "a password",
  discord: "Discord",
  google: "Google",
};

/** How a score is written: the site's minus is "−". */
export const scored = (score: number) => String(score).replace("-", "−");

/** What goes with a deleted account, in words. */
function taken(strategies: number): string {
  if (strategies === 0) return "Their votes go";
  if (strategies === 1) return "Their strategy and their votes go";
  return `Their ${strategies} strategies and their votes go`;
}

/** A player as the page shows them to the owner. No email, no account id. */
export type ShownPlayer = Omit<FoundPlayer, "id"> & {
  /** Whether it is the owner's own account. */
  own: boolean;
};

/** Why a delete is not offered: the sign-in is more than a day old. */
export const NOT_FRESH =
  "Deleting needs a sign-in from the last day. Sign out and sign in again first.";

type DeletePlayerProps = {
  player: ShownPlayer;
  onCancel: () => void;
  onGone: () => void;
};

function DeletePlayer({ player, onCancel, onGone }: DeletePlayerProps) {
  const name = player.displayUsername;
  const { busy, said, run, forget } = useOwnerAction();
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (typed.trim() !== name) {
      setWrong(true);
      return;
    }

    const gone = await run(
      "dialog",
      () => deleteUserAsOwner(player.username, typed),
      "",
    );
    if (gone) onGone();
  }

  return (
    <form method="post" onSubmit={submit}>
      <p className="mt-2 text-lg">
        {taken(player.strategies)} with it, and the scores they voted on are
        repaired. This cannot be undone. Type{" "}
        <span className="text-white">{name}</span> to confirm.
      </p>
      <div className="mt-4">
        <TextField
          label="Username"
          name="confirm-username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setWrong(false);
            forget();
          }}
          error={
            wrong
              ? "That is not their username."
              : said?.wrong
                ? said.words
                : undefined
          }
        />
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button kind="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button kind="danger" type="submit" disabled={busy}>
          Delete Forever
        </Button>
      </div>
    </form>
  );
}

type AdminPlayersProps = {
  /** The name that was looked for, if one was. */
  asked?: string;
  /** Who has that name, or nobody. */
  player: ShownPlayer | null;
  /** Whether the owner signed in within the last day, which deleting needs. */
  fresh: boolean;
};

/**
 * A player found by their username: give or take the badge, make their
 * pages anew, or delete the account.
 */
export function AdminPlayers({ asked, player, fresh }: AdminPlayersProps) {
  const router = useRouter();
  const { busy, said, run, forget } = useOwnerAction();
  const [deleting, setDeleting] = useState(false);
  /** The name of an account that was just deleted. */
  const [gone, setGone] = useState<string>();

  const name = player?.displayUsername;

  return (
    <Frame className="p-6">
      <Form
        // A field of its own for each name looked for, so it shows that name.
        key={asked ?? ""}
        action="/admin"
        prefetch={false}
        // What was said of the last one found does not stay for the next.
        onSubmit={() => {
          setGone(undefined);
          forget();
        }}
        className="flex items-end gap-2"
      >
        <input type="hidden" name="tab" value="players" />
        <div className="flex-1">
          <TextField
            label="Username"
            name="name"
            defaultValue={asked}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
        <Button kind="secondary" type="submit">
          Find
        </Button>
      </Form>

      {gone && (
        <p role="status" className="mt-5 text-base text-sky">
          {gone}&apos;s account was deleted.
        </p>
      )}
      {asked && !player && (
        <p className="mt-5 border-t border-edge/50 pt-5 text-lg">
          No player by that name.
        </p>
      )}

      {player && name && (
        <div className="mt-5 border-t border-edge/50 pt-5">
          <p className="flex flex-wrap items-center gap-2 font-display text-2xl text-white">
            {name} {player.verified && <VerifiedBadge />}
          </p>
          <p className="mt-1 text-base text-text-dim">
            Joined {MONTH.format(new Date(player.joinedAt))} ·{" "}
            {player.strategies}{" "}
            {player.strategies === 1 ? "strategy" : "strategies"}
            {player.hidden > 0 && `, ${player.hidden} hidden`} · score{" "}
            {scored(player.score)} in all ·{" "}
            {player.ways.length > 0
              ? `signs in with ${AND.format(player.ways.map((way) => WAYS[way] ?? way))}`
              : "no way to sign in"}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/players/${name}`}
              prefetch={false}
              className={buttonStyles("secondary")}
            >
              Open Their Page
            </Link>
            <Button
              kind="secondary"
              disabled={busy}
              onClick={() =>
                run(
                  "player",
                  () => refreshPages({ player: player.username }),
                  "Their pages were made anew.",
                )
              }
            >
              Refresh Pages
            </Button>
            {player.verified ? (
              <Button
                kind="danger"
                disabled={busy}
                onClick={() =>
                  run(
                    "player",
                    () => setVerified(player.username, false),
                    `${name} no longer has the badge.`,
                  )
                }
              >
                Take Badge Away
              </Button>
            ) : (
              <Button
                kind="main"
                disabled={busy}
                onClick={() =>
                  run(
                    "player",
                    () => setVerified(player.username, true),
                    `${name} has the badge now.`,
                  )
                }
              >
                Give the Badge
              </Button>
            )}
            {!player.own && (
              <Button
                kind="danger"
                disabled={!fresh}
                onClick={() => setDeleting(true)}
              >
                Delete Account
              </Button>
            )}
          </div>
          <SaidLine said={said} className="mt-3" />
          {player.own ? (
            <p className="mt-3 text-base text-text-dim">
              This is your own account. Delete it on the Account page.
            </p>
          ) : (
            !fresh && (
              <p className="mt-3 text-base text-text-dim">{NOT_FRESH}</p>
            )
          )}

          <Dialog
            title={`Delete ${name}'s Account?`}
            tone="danger"
            open={deleting}
            onClose={() => setDeleting(false)}
          >
            <DeletePlayer
              player={player}
              onCancel={() => setDeleting(false)}
              onGone={() => {
                setDeleting(false);
                setGone(name);
                router.replace("/admin?tab=players");
              }}
            />
          </Dialog>
        </div>
      )}
    </Frame>
  );
}
