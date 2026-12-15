import { useState } from "react";
import type { Opened } from "@/components/board/planner/editing-strip";
import type { SaveMode } from "@/components/strategies/save-dialog";
import { useSignedInHint } from "@/lib/accounts/signed-in-hint";
import type { YourPlanSpecialist } from "@/lib/board/boards";
import { boardAddress } from "@/lib/board/code";
import { sideOf } from "@/lib/board/placement";
import { track } from "@/lib/site/analytics";
import type { TitleAndDescription } from "@/lib/strategies/rules";
import type { BoardLayout } from "./use-board-layout";

/**
 * Saving the board, as a new strategy or as the changes to the one it was
 * opened from.
 */
export function useSaving(
  { layout, code }: BoardLayout,
  /** Every specialist Your Plan can name. */
  specialists: YourPlanSpecialist[],
  /** The game update a new strategy is saved under. */
  gameUpdate: string,
) {
  const signedIn = useSignedInHint();
  const [saving, setSaving] = useState<"new" | "changes">();
  // The strategy in the address. The strip over the board learns of it from
  // the server: nothing while it asks, and null once it is known gone.
  const [opened, setOpened] = useState<Opened | null>();
  // The title and description typed into Save Changes that are not saved yet.
  // They outlive the window, and name their strategy so they never show on
  // another.
  const [typed, setTyped] = useState<TitleAndDescription & { id: string }>();

  const empty = layout.squads.length === 0;

  // The author's own strategy, as it is saved, and its title and description
  // as they stand: the ones typed for it, or else the saved ones.
  const mine = opened?.saved
    ? {
        id: opened.id,
        title: opened.title,
        description: opened.saved.description ?? "",
        code: opened.saved.code,
        gameUpdate: opened.saved.gameUpdate,
      }
    : undefined;
  const now = mine && typed?.id === mine.id ? typed : mine;
  const titleOrDescriptionChanged =
    mine !== undefined &&
    now !== undefined &&
    (now.title !== mine.title || now.description !== mine.description);

  /** Opens the save dialog, or the ask to sign in that comes before it. */
  function saveNew() {
    if (empty) return;

    setSaving("new");
    track("strategy_save_opened", {
      board_id: layout.board,
      signed_in: signedIn,
    });
  }

  /**
   * Opens the window that saves the board, the title and the description to the
   * strategy.
   */
  function saveChanges() {
    if (empty || !mine) return;

    setSaving("changes");
  }

  /** What the strip says of the strategy in the address, as it learns it. */
  function strategyOpened(next: Opened | null | undefined) {
    setOpened(next);
    // Leaving a strategy drops what was typed for it, as it drops what was
    // changed on its board.
    if (next === undefined) {
      setTyped(undefined);
      setSaving(undefined);
    }
  }

  /**
   * Saving makes a new strategy, which starts with the title and description
   * of the author's own. One saved from someone else's says so, and starts with
   * none: those are theirs. The changes to a strategy go back to it.
   */
  function modeOf(): SaveMode | undefined {
    if (saving === "changes") {
      return (
        mine &&
        now && {
          kind: "changes",
          id: mine.id,
          code,
          title: now.title,
          description: now.description,
          changed: {
            board: code !== mine.code,
            titleAndDescription: titleOrDescriptionChanged,
          },
          onType: (next) => setTyped({ id: mine.id, ...next }),
        }
      );
    }

    const made = {
      code,
      yourPlan: layout.yourPlan,
      specialists,
      hasEnemy: layout.squads.some(
        (squad) => sideOf(layout.at, squad) === "enemy",
      ),
    };
    if (opened && !opened.isAuthor) {
      return { kind: "copy", basedOnId: opened.id, ...made };
    }

    return {
      kind: "new",
      title: now?.title,
      description: now?.description,
      ...made,
    };
  }

  return {
    empty,
    opened,
    titleOrDescriptionChanged,
    strategyOpened,
    saveNew,
    saveChanges,
    /** What someone who was sent to sign in came back to save. */
    saveOnReturn: mine ? saveChanges : saveNew,
    /** What the save dialog makes. Nothing while it is closed. */
    mode: saving && signedIn ? modeOf() : undefined,
    /** Whether the ask to sign in is open in its place. */
    asksToSignIn: saving !== undefined && !signedIn,
    /** Where signing in leads back to: this board, asking to be saved. */
    wayBack: `${boardAddress(code)}?save=1${opened ? `&strategy=${opened.id}` : ""}`,
    // A strategy stays in the update it was first saved in.
    gameUpdate: saving === "changes" && mine ? mine.gameUpdate : gameUpdate,
    close: () => setSaving(undefined),
  };
}
