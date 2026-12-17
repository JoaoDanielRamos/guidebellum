import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Opened } from "@/components/board/planner/strategy-bar";
import { savedWords } from "@/components/board/planner/use-words";
import type { SaveMode } from "@/components/strategies/save-dialog";
import { useSignedInHint } from "@/lib/accounts/signed-in-hint";
import type { YourPlanSpecialist } from "@/lib/board/boards";
import { squadsOn } from "@/lib/board/placement";
import { saveBoardLink } from "@/lib/board/planner-links";
import { track } from "@/lib/site/analytics";
import { FAILED, type Refused } from "@/lib/site/refused";
import { updateStrategy } from "@/lib/strategies/actions";
import { dropDraft } from "@/lib/strategies/draft";
import {
  checkTitleAndDescription,
  sameWords,
  type TitleAndDescription,
} from "@/lib/strategies/rules";
import type { BoardLayout } from "./use-board-layout";

/**
 * Which parts of an author's strategy differ from what is saved, or nothing
 * when none does. The analytics call a title and a description "words".
 */
export function changedPart(
  opened: Opened,
  code: string,
  words: TitleAndDescription,
): "board" | "words" | "both" | undefined {
  const board = code !== opened.saved?.code;

  if (sameWords(words, savedWords(opened))) return board ? "board" : undefined;
  return board ? "both" : "words";
}

/**
 * Saving the board, as a new strategy or as the changes to the one it was
 * opened from.
 */
export function useSaving(
  { layout, code, isEmpty }: BoardLayout,
  /** Every specialist Your Plan can name. */
  specialists: YourPlanSpecialist[],
) {
  const router = useRouter();
  const signedIn = useSignedInHint();
  // What was asked for that needs an answer first: a new strategy its title,
  // and either of them someone who is signed in.
  const [asked, setAsked] = useState<"new" | "changes">();
  // The strategy in the address. The bar over the board learns of it from the
  // server: nothing while it asks, and null once it is known gone.
  const [opened, setOpened] = useState<Opened | null>();
  // The one it is by now, for a save that comes back to a board that left it.
  const here = useRef<string>(undefined);
  const [busy, setBusy] = useState(false);
  // What was wrong with Save Changes, and the words it was sent with.
  const [refused, setRefused] = useState<
    Refused<keyof TitleAndDescription> & TitleAndDescription
  >();

  /** Opens the save dialog, or the ask to sign in that comes before it. */
  function saveNew() {
    if (isEmpty) return;

    setAsked("new");
    track("strategy_save_opened", {
      board_id: layout.board,
      signed_in: signedIn,
    });
  }

  /**
   * Saves the board, with the title and the description as they stand, to the
   * author's own strategy, and goes to its page.
   */
  async function saveChanges(words: TitleAndDescription) {
    if (isEmpty || busy || !opened?.saved) return;

    const { id } = opened;
    const part = changedPart(opened, code, words);
    if (!part) return;

    if (!signedIn) {
      setAsked("changes");
      return;
    }

    // The same rules the server goes by, so most slips never leave the page.
    const checked = checkTitleAndDescription(words);
    if (!checked.ok) {
      setRefused({ ...words, error: checked.message, field: checked.field });
      return;
    }

    setRefused(undefined);
    setBusy(true);
    try {
      const { title, description } = words;
      // A board is saved without what the game no longer has, so it is only
      // sent when it changed: a new title alone leaves an older board be.
      const problem = await updateStrategy(id, {
        title,
        description,
        ...(part !== "words" && { code }),
      });
      if (problem) setRefused({ ...words, ...problem });
      else {
        track("strategy_updated", { board_id: layout.board, part });
        if (here.current === id) {
          // What was sent is what is saved by now, so it stays on screen until
          // the strategy's page takes over.
          setOpened({ ...opened, title, saved: { description, code } });
          router.push(`/strategies/${id}`);
        }
        dropDraft(id, words);
      }
    } catch {
      setRefused({ ...words, error: FAILED });
    }
    setBusy(false);
  }

  /** What the bar says of the strategy in the address, as it learns it. */
  function strategyOpened(next: Opened | null | undefined) {
    here.current = next?.id;
    setOpened(next);
    setRefused(undefined);
    if (next === undefined) setAsked(undefined);
  }

  /**
   * Saving makes a new strategy, which starts with the title and description
   * of the author's own. One saved from someone else's says so, and starts with
   * none: those are theirs. What was typed for either before is where it goes
   * on from. See `useDraft`.
   */
  function modeOf(): SaveMode {
    const made = {
      code,
      yourPlan: layout.yourPlan,
      specialists,
      hasEnemy: squadsOn(layout, "enemy").length > 0,
    };
    if (opened && !opened.isAuthor) {
      return { kind: "copy", basedOnId: opened.id, ...made };
    }

    return {
      kind: "new",
      from: opened ? { id: opened.id, ...savedWords(opened) } : undefined,
      ...made,
    };
  }

  return {
    opened,
    strategyOpened,
    saveNew,
    saveChanges,
    /** Whether Save Changes is on its way. */
    busy,
    refused,
    /**
     * What someone who was sent to sign in came back for. A link can ask for
     * it as well, so it never saves anything by itself: the author of the
     * strategy finds Save Changes in the bar, and anyone else the window.
     */
    saveOnReturn() {
      if (!opened?.isAuthor) saveNew();
    },
    /** What the save dialog makes. Nothing while it is closed. */
    mode: asked === "new" && signedIn ? modeOf() : undefined,
    /** Whether the ask to sign in is open in its place. */
    asksToSignIn: asked !== undefined && !signedIn,
    /** Where signing in leads back to: this board, asking to be saved. */
    wayBack: saveBoardLink(code, opened?.id),
    close: () => setAsked(undefined),
    /** Lets go of the words that were typed, once they are saved. */
    saved: () => dropDraft(opened?.id),
  };
}

export type Saving = ReturnType<typeof useSaving>;
