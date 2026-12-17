"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { Artwork } from "@/components/ui/artwork";
import { Button, buttonStyles } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormProblem } from "@/components/ui/form-problem";
import { TextField } from "@/components/ui/text-field";
import { withNext } from "@/lib/accounts/rules";
import type { YourPlanSpecialist } from "@/lib/board/boards";
import type { YourPlan } from "@/lib/board/layout";
import { track } from "@/lib/site/analytics";
import { FAILED, type Refused } from "@/lib/site/refused";
import { lengthOf } from "@/lib/site/text";
import { publishStrategy } from "@/lib/strategies/actions";
import { useDraft } from "@/lib/strategies/draft";
import {
  checkTitleAndDescription,
  comesWithBoard,
  sayProblem,
  TITLE,
  type TitleAndDescription,
} from "@/lib/strategies/rules";

/** The board a new strategy is made of, and what the form shows of it. */
type BoardToSave = {
  /** The board's code, as its address has it. */
  code: string;
  yourPlan: YourPlan;
  /** Every specialist Your Plan can name, for the portraits. */
  specialists: YourPlanSpecialist[];
  /** Whether a squad stands on the enemy's side. */
  hasEnemy: boolean;
};

/** What saving makes: a new strategy, or a copy of someone's. */
export type SaveMode = BoardToSave &
  (
    | {
        kind: "new";
        /** The strategy of one's own it is made of, if it is. */
        from?: TitleAndDescription & { id: string };
      }
    | { kind: "copy"; basedOnId: string }
  );

/** What the form starts from where nothing was typed before. */
function savedIn(mode: SaveMode): TitleAndDescription & { id?: string } {
  return mode.kind === "copy"
    ? { id: mode.basedOnId, title: "", description: "" }
    : (mode.from ?? { title: "", description: "" });
}

/** What the dialog says of the board, and what is counted of it. */
export type SavedBoard = {
  id: string;
  /** As the board's own pick names it, such as 1v1. */
  name: string;
  /** The squads on it, the enemy's with them. */
  squads: number;
  /** The game update the strategy is saved under. */
  gameUpdate: string;
};

type FormProps = {
  mode: SaveMode;
  board: SavedBoard;
  onClose: () => void;
  /** Told once what was typed is saved. */
  onSaved: () => void;
};

/** What Your Plan adds to the strategy, in a line. */
function ComesWith({
  yourPlan,
  specialists,
}: Pick<BoardToSave, "yourPlan" | "specialists">) {
  const comes = comesWithBoard(yourPlan);
  const portraits = specialists.filter(({ id }) =>
    yourPlan.specialists.includes(id),
  );

  return (
    <div className="mt-4 flex items-center gap-3 border border-edge/50 bg-panel/40 p-2.5">
      {portraits.length > 0 && (
        <span className="flex shrink-0 -space-x-1.5">
          {portraits.map(({ id, icon }) => (
            <Artwork
              key={id}
              src={icon}
              alt=""
              width={128}
              height={128}
              unoptimized
              boxed
              className="size-8 border border-edge bg-void object-cover object-[50%_25%]"
            />
          ))}
        </span>
      )}
      {comes ? (
        <p className="flex-1 text-base text-text-dim">
          <span className="text-text">{comes.what}</span>{" "}
          {comes.one
            ? "comes with the board. To change it, cancel and change it on the board."
            : "come with the board. To change them, cancel and change them on the board."}
        </p>
      ) : (
        <p className="flex-1 text-base text-text-dim">
          No specialists, starting lineups, powers or support cards come with
          the board. To add some, cancel and pick them in Your Plan, under the
          board.
        </p>
      )}
    </div>
  );
}

function SaveForm({ mode, board, onClose, onSaved }: FormProps) {
  const router = useRouter();
  const saved = savedIn(mode);
  const [draft, keep] = useDraft(saved.id, saved);
  // What is typed in the planner outlives the form. One that makes another
  // strategy of one's own keeps it to itself, and leaves the first as it was.
  const apart = mode.kind === "new" && mode.from !== undefined;
  const [own, setOwn] = useState<TitleAndDescription>(draft);
  // What was sent stays on screen until the strategy's page takes over.
  const [sent, setSent] = useState<TitleAndDescription>();
  const { title, description } = sent ?? (apart ? own : draft);
  const type = apart ? setOwn : keep;
  const [problem, setProblem] = useState<Refused<keyof TitleAndDescription>>();
  const [busy, setBusy] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    // The same rules the server goes by, so most slips never leave the page.
    const checked = checkTitleAndDescription({ title, description });
    if (!checked.ok) {
      setProblem({ error: checked.message, field: checked.field });
      return;
    }

    setProblem(undefined);
    setBusy(true);
    try {
      const answer = await publishStrategy({
        title,
        description,
        code: mode.code,
        basedOnId: mode.kind === "copy" ? mode.basedOnId : undefined,
      });
      if ("id" in answer) {
        track("strategy_published", {
          board_id: board.id,
          squad_count: board.squads,
          copy: mode.kind === "copy",
          specialist_count: mode.yourPlan.specialists.length,
          lineup_count: mode.yourPlan.lineups.length,
          card_count: mode.yourPlan.reinforcements.length,
          enemy_side: mode.hasEnemy,
        });
        setSent({ title, description });
        onSaved();
        router.push(`/strategies/${answer.id}`);
        return;
      }
      setProblem(answer);
    } catch {
      setProblem({ error: FAILED });
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit} noValidate>
      <p className="mt-1 text-lg text-text-dim">
        Strategies are public: anyone can open it, copy it and vote on it.
      </p>

      <div className="mt-5">
        <TextField
          label="Title"
          name="title"
          autoComplete="off"
          required
          value={title}
          onChange={(event) => {
            type({ title: event.target.value, description });
            if (problem?.field === "title") setProblem(undefined);
          }}
          counter={{ value: lengthOf(title), max: TITLE.max }}
          error={problem?.field === "title" ? problem.error : undefined}
        />
      </div>

      <ComesWith yourPlan={mode.yourPlan} specialists={mode.specialists} />

      <FormProblem
        problem={
          // The description is written beside the board, out of reach here.
          problem && problem.field !== "title" ? sayProblem(problem) : undefined
        }
        always
        className="mt-4 empty:hidden"
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <span className="text-base text-text-dim">
          {board.name} · {board.squads}{" "}
          {board.squads === 1 ? "squad" : "squads"} · {board.gameUpdate}
        </span>
        <div className="ml-auto flex gap-2">
          <Button kind="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button kind="main" type="submit" disabled={busy} className="px-8">
            Publish
          </Button>
        </div>
      </div>
    </form>
  );
}

type SaveDialogProps = Omit<FormProps, "mode"> & {
  /** Nothing while the dialog is closed. */
  mode: SaveMode | undefined;
};

/**
 * Asks for the title a board needs to be a strategy, and publishes it with
 * the description that is written beside the board. Everything else a strategy
 * holds is on the board already and travels in its code.
 */
export function SaveDialog({ mode, onClose, ...form }: SaveDialogProps) {
  return (
    <Dialog
      title="Save as Strategy"
      open={mode !== undefined}
      onClose={onClose}
    >
      {mode && <SaveForm {...form} mode={mode} onClose={onClose} />}
    </Dialog>
  );
}

type SignInToSaveProps = {
  open: boolean;
  /** The board's own address, which asks for the save dialog on the way back. */
  back: string;
  onClose: () => void;
};

/** What Save Strategy opens for a visitor who is not signed in. */
export function SignInToSave({ open, back, onClose }: SignInToSaveProps) {
  return (
    <Dialog title="Sign In to Save" open={open} onClose={onClose}>
      <p className="mt-2 text-lg">
        Your board stays here while you sign in, and you come back to it after.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button kind="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Link
          href={withNext("/sign-up", back)}
          prefetch={false}
          className={buttonStyles("secondary")}
        >
          Create Account
        </Link>
        <Link
          href={withNext("/sign-in", back)}
          prefetch={false}
          className={buttonStyles("main")}
        >
          Sign In
        </Link>
      </div>
    </Dialog>
  );
}
