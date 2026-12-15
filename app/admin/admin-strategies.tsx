"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import {
  deleteStrategyAsOwner,
  refreshPages,
  setHidden,
} from "@/app/admin/actions";
import { SaidLine, useOwnerAction } from "@/app/admin/admin-action";
import { NOT_FRESH, scored } from "@/app/admin/admin-players";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Frame } from "@/components/ui/frame";
import { TextField } from "@/components/ui/text-field";
import type { FoundStrategy } from "@/lib/server/strategies";

/** A strategy as the page shows it to the owner, with its board by name. */
export type ShownStrategy = FoundStrategy & { boardName: string };

type DeleteStrategyProps = {
  strategy: ShownStrategy;
  onCancel: () => void;
  onGone: () => void;
};

function DeleteStrategy({ strategy, onCancel, onGone }: DeleteStrategyProps) {
  const { busy, said, run, forget } = useOwnerAction();
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (typed.trim() !== strategy.title) {
      setWrong(true);
      return;
    }

    const gone = await run(
      "dialog",
      () => deleteStrategyAsOwner(strategy.id, typed),
      "",
    );
    if (gone) onGone();
  }

  return (
    <form method="post" onSubmit={submit}>
      <p className="mt-2 text-lg">
        It goes for good, with its votes. Copies that other players saved from
        it stay. This cannot be undone. Type{" "}
        <span className="text-white">{strategy.title}</span> to confirm.
      </p>
      <div className="mt-4">
        <TextField
          label="Title"
          name="confirm-title"
          autoComplete="off"
          spellCheck={false}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setWrong(false);
            forget();
          }}
          error={
            wrong
              ? "That is not its title."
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

type AdminStrategiesProps = {
  /** The address or id that was looked for, if one was. */
  asked?: string;
  /** The strategy it names, hidden or not, or none. */
  strategy: ShownStrategy | null;
  /** Whether the owner signed in within the last day, which deleting needs. */
  fresh: boolean;
};

/**
 * A strategy found by its address or its id: hide it or show it again, make
 * its page anew, or delete it.
 */
export function AdminStrategies({
  asked,
  strategy,
  fresh,
}: AdminStrategiesProps) {
  const router = useRouter();
  const { busy, said, run, forget } = useOwnerAction();
  const [deleting, setDeleting] = useState(false);
  /** The title of a strategy that was just deleted. */
  const [gone, setGone] = useState<string>();

  return (
    <Frame className="p-6">
      <Form
        // A field of its own for each address looked for, so it shows it.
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
        <input type="hidden" name="tab" value="strategies" />
        <div className="flex-1">
          <TextField
            label="Strategy address or id"
            name="strategy"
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
          {gone} was deleted.
        </p>
      )}
      {asked && !strategy && (
        <p className="mt-5 border-t border-edge/50 pt-5 text-lg">
          No strategy at that address.
        </p>
      )}

      {strategy && (
        <div className="mt-5 border-t border-edge/50 pt-5">
          <p className="font-display text-xl break-words text-white">
            {strategy.title}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-base text-text-dim">
            by
            <Link
              href={`/admin?tab=players&name=${strategy.author.displayUsername}`}
              prefetch={false}
              className="text-sky underline-offset-4 hover:underline"
            >
              {strategy.author.displayUsername}
            </Link>
            {strategy.author.verified && <VerifiedBadge />}
            <span>
              · {strategy.boardName} · {strategy.gameUpdate} · score{" "}
              {scored(strategy.score)} ·{" "}
              <span className={strategy.hidden ? "text-red-300" : undefined}>
                {strategy.hidden ? "hidden" : "shown"}
              </span>
            </span>
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {!strategy.hidden && (
              <Link
                href={`/strategies/${strategy.id}`}
                prefetch={false}
                className={buttonStyles("secondary")}
              >
                Open It
              </Link>
            )}
            <Button
              kind="secondary"
              disabled={busy}
              onClick={() =>
                run(
                  "strategy",
                  () => refreshPages({ strategy: strategy.id }),
                  "Its page was made anew.",
                )
              }
            >
              Refresh Pages
            </Button>
            <Button
              kind="secondary"
              disabled={busy}
              onClick={() =>
                run(
                  "strategy",
                  () => setHidden(strategy.id, !strategy.hidden),
                  strategy.hidden
                    ? "It is shown again. The lists follow within a minute."
                    : "It is hidden. The lists follow within a minute.",
                )
              }
            >
              {strategy.hidden ? "Show" : "Hide"}
            </Button>
            <Button
              kind="danger"
              disabled={!fresh}
              onClick={() => setDeleting(true)}
            >
              Delete Strategy
            </Button>
          </div>
          <SaidLine said={said} className="mt-3" />
          {!fresh && (
            <p className="mt-3 text-base text-text-dim">{NOT_FRESH}</p>
          )}

          <Dialog
            title="Delete This Strategy?"
            tone="danger"
            open={deleting}
            onClose={() => setDeleting(false)}
          >
            <DeleteStrategy
              strategy={strategy}
              onCancel={() => setDeleting(false)}
              onGone={() => {
                setDeleting(false);
                setGone(strategy.title);
                router.replace("/admin?tab=strategies");
              }}
            />
          </Dialog>
        </div>
      )}
    </Frame>
  );
}
