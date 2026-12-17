import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { useStrategyInAddress } from "@/components/board/planner/address";
import { BUTTON, DANGER, SAVE } from "@/components/board/planner/buttons";
import { changesOf, type Saving } from "@/components/board/planner/use-saving";
import { useWords } from "@/components/board/planner/use-words";
import { DeleteStrategy } from "@/components/strategies/delete-strategy";
import { FormProblem } from "@/components/ui/form-problem";
import { Frame } from "@/components/ui/frame";
import { track } from "@/lib/site/analytics";
import { strategyForEditing, type ForEditing } from "@/lib/strategies/actions";
import { dropDraft } from "@/lib/strategies/draft";
import { NO_SQUADS, sayProblem, TITLE } from "@/lib/strategies/rules";

/**
 * The strategy a board was opened from, as the server last said of it: its
 * title, whose it is, whether that is the visitor, and for its author what
 * can be changed from the planner.
 */
export type Opened = ForEditing & { id: string };

/** The title with the line under it, and the buttons. */
const NAMES = "min-w-0 flex-1 basis-72";
const LINE = "mt-0.5 text-base leading-snug text-text-dim";
/** On a phone the buttons go across the bar, two of the lesser ones abreast. */
const BUTTONS =
  "ml-auto grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center";

/**
 * The bar while it is not known whose strategy this is. Its places are kept,
 * so nothing moves once it is.
 */
function Waiting({ line = false }: { line?: boolean }) {
  return (
    <>
      <div aria-hidden className={NAMES}>
        <div className="h-8" />
        {line && <p className={LINE}>&nbsp;</p>}
      </div>
      <div aria-hidden className={`${BUTTONS} invisible`}>
        <span className={`${SAVE} col-span-2`}>Save Strategy</span>
      </div>
    </>
  );
}

type KnownBarProps = {
  boardId: string;
  /** The board's code, as its address has it. */
  code: string;
  /** Whether the board has no squads, and so nothing to save. */
  empty: boolean;
  saving: Saving;
};

function KnownBar({ boardId, code, empty, saving }: KnownBarProps) {
  const id = useStrategyInAddress();
  const { strategy, words, isDraft, keep } = useWords(saving.opened);
  const [deleting, setDeleting] = useState(false);
  const tell = useEffectEvent(saving.strategyOpened);

  useEffect(() => {
    if (!id) return;

    let left = false;
    strategyForEditing(id).then(
      (answer) => {
        if (left) return;

        tell(answer && { ...answer, id });
        if (answer) {
          track("strategy_opened_in_planner", { own: answer.isAuthor });
        }
      },
      // Without an answer the board is a board like any other.
      () => {
        if (!left) tell(null);
      },
    );

    return () => {
      left = true;
      tell(undefined);
    };
  }, [id]);

  if (strategy === undefined) return <Waiting line />;

  const nothing = empty ? NO_SQUADS : undefined;
  const changed = strategy && changesOf(strategy, code, words);
  // What was wrong is no longer said of words that were changed since.
  const problem =
    saving.refused?.title === words.title &&
    saving.refused.description === words.description
      ? saving.refused
      : undefined;

  return (
    <>
      <div className={NAMES}>
        <input
          type="text"
          name="title"
          aria-label="Title"
          aria-invalid={problem?.field === "title" || undefined}
          placeholder="Untitled Strategy"
          autoComplete="off"
          maxLength={TITLE.max}
          value={words.title}
          onChange={(event) => keep({ ...words, title: event.target.value })}
          className="block h-8 w-full border-b border-transparent bg-transparent font-display text-xl text-ellipsis text-white outline-none placeholder:text-text-dim/60 hover:border-edge focus:border-sky aria-invalid:border-red-400 sm:text-2xl"
        />
        {strategy?.isAuthor ? (
          <>
            <p className={LINE}>
              <span className="text-sky">Editing your strategy</span>
              {changed && (
                <>
                  {" "}
                  · <span className="text-credit-soft">Not saved yet</span>
                </>
              )}
            </p>
            {strategy.saved?.hasGone && (
              <p className={LINE}>
                Its cannons left the game in Update 2.2. They come off your
                strategy when you save a changed board.
              </p>
            )}
          </>
        ) : (
          strategy && (
            <p className={`${LINE} wrap-anywhere`}>
              A copy of{" "}
              <Link
                href={`/strategies/${strategy.id}`}
                className="text-sky hover:text-white"
              >
                {strategy.title}
              </Link>{" "}
              by{" "}
              <Link
                href={`/players/${strategy.author.displayUsername}`}
                className="ph-no-capture text-sky hover:text-white"
              >
                {strategy.author.displayUsername}
              </Link>
              {strategy.author.verified && (
                <VerifiedBadge className="ml-1.5 align-middle" />
              )}
              . Saving makes a new strategy of yours.
            </p>
          )
        )}
      </div>

      {strategy?.isAuthor ? (
        // On a phone the one that saves comes first and the one that deletes
        // last.
        <div className={BUTTONS}>
          <button
            type="button"
            className={`${DANGER} order-last col-span-2 sm:order-none sm:mr-2`}
            onClick={() => setDeleting(true)}
          >
            Delete Strategy
          </button>
          <Link
            href="/board"
            onNavigate={() => dropDraft(strategy.id)}
            className={`${BUTTON} text-center`}
          >
            Stop Editing
          </Link>
          <button
            type="button"
            aria-disabled={empty}
            title={nothing}
            onClick={saving.saveNew}
            className={BUTTON}
          >
            Save as New
          </button>
          <button
            type="button"
            aria-disabled={empty || !changed || saving.busy}
            title={nothing ?? (changed ? undefined : "Nothing has changed.")}
            onClick={() => saving.saveChanges(words)}
            className={`${SAVE} order-first col-span-2 sm:order-none`}
          >
            Save Changes
          </button>
        </div>
      ) : (
        <div className={BUTTONS}>
          {!strategy && isDraft && (
            <span className="col-span-2 text-base text-text-dim sm:mr-1.5">
              Draft kept in this browser
            </span>
          )}
          <button
            type="button"
            aria-disabled={empty}
            title={nothing}
            onClick={saving.saveNew}
            className={`${SAVE} col-span-2`}
          >
            {strategy ? "Save as My Strategy" : "Save Strategy"}
          </button>
        </div>
      )}

      <FormProblem
        problem={problem && sayProblem(problem)}
        always
        className="basis-full empty:hidden"
      />

      {strategy?.isAuthor && (
        <DeleteStrategy
          id={strategy.id}
          boardId={boardId}
          open={deleting}
          onClose={() => setDeleting(false)}
          keepsWayBack
          onDeleted={() => {
            // The board stays, as a board like any other.
            setDeleting(false);
            dropDraft(strategy.id);
            saving.strategyOpened(null);
          }}
        />
      )}
    </>
  );
}

type StrategyBarProps = KnownBarProps & {
  /**
   * Whether the page is the browser's own yet, which alone knows its address
   * and what was typed before.
   */
  isLive: boolean;
};

/**
 * The bar over the board: the title of the strategy the board is to be, typed
 * in place, whose strategy it was opened from, and the ways to save it.
 *
 * A board opened from a strategy has it in the address, after `?strategy=`.
 * Its author can save the changes back to it, and delete it. Anyone else can
 * save a copy, which is a strategy of their own. The server is asked whose it
 * is once the page is on screen, so the page stays the same for everyone.
 */
export function StrategyBar({ isLive, ...bar }: StrategyBarProps) {
  return (
    <Frame className="col-span-full flex flex-wrap items-center gap-x-5 gap-y-2.5 px-4 pt-3 pb-4 sm:py-2.5 sm:pr-3.5">
      {isLive ? <KnownBar {...bar} /> : <Waiting />}
    </Frame>
  );
}
