import dynamic from "next/dynamic";
import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { SMALL } from "@/components/board/planner/buttons";
import type { Opened } from "@/components/board/planner/strategy-bar";
import type { DescriptionChoice } from "@/components/board/planner/use-description-choice";
import { useWords } from "@/components/board/planner/use-words";
import { DESCRIPTION_ASKS } from "@/components/strategies/description-field";
import { frameStyles } from "@/components/ui/frame";
import {
  descriptionLength,
  readDescription,
  wordsOf,
} from "@/lib/strategies/description";
import { DESCRIPTION_MAX } from "@/lib/strategies/rules";

/** Its name, small enough to leave room for the counter in a narrow column. */
const NAME = "font-display text-xs tracking-wide text-ice uppercase";

/** Its library is fetched once the panel is open, which on a phone it may never be. */
const DescriptionEditor = dynamic(
  () => import("@/components/strategies/description-editor"),
  { ssr: false, loading: () => <div aria-busy className="flex-1" /> },
);

/** From this width up there is room for the panel beside the board. */
const BESIDE = "(min-width: 84rem)";

/**
 * Which of the three shows: the panel, or what opens it, which is a tab beside
 * the board and a row over it. With nothing chosen the panel is open where it
 * has room beside the board, by the styles alone, so the page comes from the
 * server as it stays.
 */
const SHOWS = {
  default: {
    panel: "hidden min-[84rem]:flex",
    row: "flex min-[84rem]:hidden",
    tab: "hidden",
  },
  shown: { panel: "flex", row: "hidden", tab: "hidden" },
  hidden: {
    panel: "hidden",
    row: "flex min-[84rem]:hidden",
    tab: "hidden min-[84rem]:flex",
  },
};

type ChoiceProps = {
  choice: DescriptionChoice | null;
  onChoose: (choice: DescriptionChoice) => void;
};

type PanelProps = ChoiceProps & {
  /** The description as it stands, or nothing while it is not known. */
  description?: string;
  /** Told that the panel is asked for, before it shows. */
  onShow?: () => void;
  /** The editor, once there is one. */
  children?: ReactNode;
};

/** The panel, the row and the tab, around whatever the text is written in. */
function Panel({
  choice,
  onChoose,
  description,
  onShow,
  children,
}: PanelProps) {
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  const row = useRef<HTMLButtonElement>(null);
  const tab = useRef<HTMLButtonElement>(null);
  const shows = SHOWS[choice ?? "default"];

  const length = descriptionLength(description ?? "");
  const counter = description !== undefined && `${length} / ${DESCRIPTION_MAX}`;
  const opens = {
    type: "button",
    "aria-expanded": false,
    "aria-controls": id,
    onClick: show,
  } as const;

  /** Shows the panel with the cursor in the text, where it was left. */
  function show() {
    flushSync(() => {
      onShow?.();
      onChoose("shown");
    });
    // The first time there is no editor yet, and it takes the cursor itself.
    panel.current?.querySelector<HTMLElement>("[contenteditable]")?.focus();
  }

  function hide() {
    flushSync(() => onChoose("hidden"));
    // Only the one that shows at this width can take the focus.
    row.current?.focus();
    tab.current?.focus();
  }

  return (
    // One place for all three. The editor moves with it when the window is
    // made wider or narrower, and keeps its cursor and its undo.
    <div className="col-span-full min-w-0 min-[84rem]:sticky min-[84rem]:top-4 min-[84rem]:col-start-3 min-[84rem]:row-start-3">
      <div
        className={`${frameStyles()} ${shows.row} items-center gap-4 py-2 pr-3 pl-4`}
      >
        <span className={NAME}>Description</span>
        <span className="ph-no-capture min-w-0 flex-1 truncate text-base text-text-dim">
          {description === ""
            ? DESCRIPTION_ASKS
            : description && wordsOf(readDescription(description))}
        </span>
        <button {...opens} ref={row} className={SMALL}>
          Show<span className="sr-only"> description</span>
        </button>
      </div>

      <button
        {...opens}
        ref={tab}
        className={`${frameStyles({ tone: "active" })} ${shows.tab} h-60 w-full items-center justify-center gap-3 text-white transition [writing-mode:vertical-rl] hover:brightness-125`}
      >
        <span className="font-display text-sm tracking-wider uppercase">
          Description
        </span>
        <span className="text-sm text-sky tabular-nums">{counter}</span>
      </button>

      <section
        id={id}
        ref={panel}
        aria-labelledby={`${id}-name`}
        className={`${frameStyles()} ${shows.panel} h-88 flex-col before:transition-colors has-[[contenteditable]:focus]:before:bg-edge-bright min-[84rem]:h-[calc(100dvh-2rem)]`}
      >
        <div className="flex items-center gap-3 pt-2.5 pr-3 pb-2 pl-4">
          <h2 id={`${id}-name`} className={NAME}>
            Description
          </h2>
          <span
            className={`ml-auto text-sm whitespace-nowrap tabular-nums ${length > DESCRIPTION_MAX ? "text-red-300" : "text-text-dim"}`}
          >
            {counter}
          </span>
          <button
            type="button"
            aria-expanded
            aria-controls={id}
            onClick={hide}
            className={SMALL}
          >
            Hide<span className="sr-only"> description</span>
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

type LivePanelProps = ChoiceProps & {
  /** The strategy in the address. See `useSaving`. */
  opened: Opened | null | undefined;
};

function subscribe(listener: () => void): () => void {
  const query = window.matchMedia(BESIDE);

  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

function LivePanel({ opened, choice, onChoose }: LivePanelProps) {
  const { strategy, words, keep } = useWords(opened);
  const isWide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(BESIDE).matches,
    () => false,
  );
  const id = useId();

  // Each strategy has an editor of its own, whose undo holds no other's words.
  const whose = strategy?.id ?? "new";
  // The one whose editor was asked for by a click, and starts with the cursor.
  const [askedFor, setAskedFor] = useState<string>();
  // Once the editor is there it stays, and Hide only hides it.
  const [isNeeded, setIsNeeded] = useState(false);
  if (!isNeeded && (choice ? choice === "shown" : isWide)) setIsNeeded(true);

  const isKnown = strategy !== undefined;

  return (
    <Panel
      choice={choice}
      onChoose={onChoose}
      description={isKnown ? words.description : undefined}
      onShow={() => setAskedFor(whose)}
    >
      {isKnown && isNeeded && (
        <DescriptionEditor
          key={whose}
          look="panel"
          field={{ id, className: "" }}
          label="Description"
          value={words.description}
          onChange={(description) => keep({ ...words, description })}
          autoFocus={askedFor === whose}
          invalid={descriptionLength(words.description) > DESCRIPTION_MAX}
          placeholder={DESCRIPTION_ASKS}
        />
      )}
    </Panel>
  );
}

type DescriptionPanelProps = LivePanelProps & {
  /** Whether the page is the browser's own yet. See `StrategyBar`. */
  isLive: boolean;
};

/**
 * The description of the strategy the board is to be, beside the board, so it
 * can be written while the board is laid out. Where there is no room beside
 * the board it is over it. It can be hidden, which leaves the room to the
 * board.
 */
export function DescriptionPanel({
  isLive,
  opened,
  choice,
  onChoose,
}: DescriptionPanelProps) {
  return isLive ? (
    <LivePanel opened={opened} choice={choice} onChoose={onChoose} />
  ) : (
    <Panel choice={choice} onChoose={onChoose} />
  );
}
