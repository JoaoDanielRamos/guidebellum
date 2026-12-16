"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { Artwork } from "@/components/ui/artwork";
import { Button, buttonStyles } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormProblem } from "@/components/ui/form-problem";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import { withNext } from "@/lib/accounts/rules";
import type { YourPlanSpecialist } from "@/lib/board/boards";
import type { YourPlan } from "@/lib/board/layout";
import { track } from "@/lib/site/analytics";
import { FAILED, type Refused } from "@/lib/site/refused";
import { lengthOf } from "@/lib/site/text";
import {
  publishStrategy,
  updateStrategy,
  updateStrategyTitleAndDescription,
} from "@/lib/strategies/actions";
import {
  checkTitleAndDescription,
  comesWithBoard,
  DESCRIPTION_MAX,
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

/**
 * What saving makes: a new strategy, a copy of someone's, another title and
 * description for one, or the changes to one, which are its board and its
 * title and description together.
 */
export type SaveMode =
  /** With what the form starts with, for a strategy made of one's own. */
  | ({ kind: "new"; title?: string; description?: string } & BoardToSave)
  | ({ kind: "copy"; basedOnId: string } & BoardToSave)
  | {
      kind: "title-and-description";
      id: string;
      title: string;
      description: string | null;
    }
  | ({
      kind: "changes";
      id: string;
      /** The board's code, as its address has it. */
      code: string;
      /** What differs from what is saved, for the count of it. */
      changed: Changed;
      /**
       * The title and the description are kept by whoever opened the form, and
       * outlive it: this is told them as they are typed.
       */
      onType: (typed: TitleAndDescription) => void;
    } & TitleAndDescription);

/** Which parts of a strategy an author changed. */
type Changed = { board: boolean; titleAndDescription: boolean };

/** The same for the analytics, which call a title and a description "words". */
function changedPart({ board, titleAndDescription }: Changed) {
  if (board && titleAndDescription) return "both";

  return titleAndDescription ? "words" : "board";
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

function SaveForm({ mode, board, onClose }: FormProps) {
  const router = useRouter();
  const [own, setOwn] = useState<TitleAndDescription>({
    title: mode.kind === "copy" ? "" : (mode.title ?? ""),
    description: mode.kind === "copy" ? "" : (mode.description ?? ""),
  });
  // The changes to a strategy keep what is typed outside the form.
  const { title, description } = mode.kind === "changes" ? mode : own;
  const type = mode.kind === "changes" ? mode.onType : setOwn;
  const [problem, setProblem] = useState<Refused<keyof TitleAndDescription>>();
  const [busy, setBusy] = useState(false);
  // Whether a strategy that is published is being changed, not one made.
  const changes =
    mode.kind === "title-and-description" || mode.kind === "changes";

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
      if (mode.kind === "title-and-description") {
        const refused = await updateStrategyTitleAndDescription(mode.id, {
          title,
          description,
        });
        if (!refused) {
          track("strategy_updated", {
            board_id: board.id,
            part: changedPart({ board: false, titleAndDescription: true }),
          });
          onClose();
          return;
        }
        setProblem(refused);
      } else if (mode.kind === "changes") {
        const refused = await updateStrategy(mode.id, {
          title,
          description,
          code: mode.code,
        });
        if (!refused) {
          track("strategy_updated", {
            board_id: board.id,
            part: changedPart(mode.changed),
          });
          // The dialog stays as it is until the strategy's page takes over.
          router.push(`/strategies/${mode.id}`);
          return;
        }
        setProblem(refused);
      } else {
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
          // The dialog stays as it is until the strategy's page takes over.
          router.push(`/strategies/${answer.id}`);
          return;
        }
        setProblem(answer);
      }
    } catch {
      setProblem({ error: FAILED });
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit} noValidate>
      {mode.kind === "changes" ? (
        <p className="mt-1 text-lg text-text-dim">
          The board and these words are saved together.
        </p>
      ) : (
        mode.kind !== "title-and-description" && (
          <p className="mt-1 text-lg text-text-dim">
            Strategies are public: anyone can open it, copy it and vote on it.
          </p>
        )
      )}

      <div className="mt-5 space-y-4">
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
        <TextArea
          label="Description"
          name="description"
          placeholder="What is the plan? What does it beat, and what beats it?"
          value={description}
          onChange={(event) => {
            type({ title, description: event.target.value });
            if (problem?.field === "description") setProblem(undefined);
          }}
          counter={{ value: lengthOf(description), max: DESCRIPTION_MAX }}
          error={problem?.field === "description" ? problem.error : undefined}
          hint="Optional. Plain text; line breaks are kept."
        />
      </div>

      {!changes && (
        <ComesWith yourPlan={mode.yourPlan} specialists={mode.specialists} />
      )}

      <FormProblem
        problem={problem?.field ? undefined : problem?.error}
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
          <Button
            kind="main"
            type="submit"
            disabled={busy}
            className={changes ? "" : "px-8"}
          >
            {changes ? "Save Changes" : "Publish"}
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
 * Asks for the two things a board lacks to be a strategy, a title and a
 * description, and publishes it. Everything else a strategy holds is on the
 * board already and travels in its code. The same form changes a strategy
 * that is published: its title and description alone, or with its board.
 */
export function SaveDialog({ mode, onClose, ...form }: SaveDialogProps) {
  return (
    <Dialog
      title={
        mode?.kind === "title-and-description"
          ? "Edit Title and Description"
          : mode?.kind === "changes"
            ? "Save Changes"
            : "Save as Strategy"
      }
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
