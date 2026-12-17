import { useSyncExternalStore, type ReactNode } from "react";
import { NO_ROOM, RING, SIDE_LOOK } from "@/components/board/board-look";
import type { StageUnit } from "@/components/board/stage/squad-face";
import { Artwork } from "@/components/ui/artwork";
import type { Side } from "@/lib/board/layout";

/** Left out where there is no mouse, as on a phone, for what needs one. */
const WITH_MOUSE = "[@media(hover:none)]:hidden";

/** A ring around a squad, as the board draws it. Dashed is for aircraft. */
function RingIcon({ dashed = false }: { dashed?: boolean }) {
  return (
    <span
      className={`grid size-full place-items-center rounded-full border-[1.5px] ${
        dashed ? "border-dashed" : ""
      } ${RING.yours}`}
    >
      <span className="size-2.5 bg-ice" />
    </span>
  );
}

/** A squad that stands on the board, in its side's colours. */
function SquadIcon({ side, unit }: { side: Side; unit: StageUnit }) {
  return (
    <span
      className={`relative block size-full overflow-hidden border-2 ${SIDE_LOOK[side].squad.page}`}
    >
      <Artwork
        src={unit.thumbnail}
        alt=""
        width={174}
        height={174}
        unoptimized
        className="size-full object-cover"
      />
    </span>
  );
}

/** Four squares of the grid, one of them lit. */
function SquareIcon() {
  return (
    <svg viewBox="0 0 34 34" className="size-full">
      <path
        d="M1 1h32v32H1zM17 1v32M1 17h32"
        className="fill-panel stroke-edge"
      />
      <path d="M1 1h16v16H1z" className="fill-white/25 stroke-white" />
    </svg>
  );
}

/** The two fields with a flank on each side of them, the player's own lit. */
function FlanksIcon() {
  return (
    <svg viewBox="0 0 34 34" className="size-full">
      <path
        d="M11 1h12v15H11zM1 18h8v15H1zM25 18h8v15h-8z"
        className="fill-red-500/20 stroke-red-400/50"
      />
      <path d="M11 18h12v15H11z" className="fill-panel stroke-edge" />
      <path d="M1 1h8v15H1zM25 1h8v15h-8z" className="fill-sky/35 stroke-sky" />
    </svg>
  );
}

/** A box being drawn over the board, with the pointer at its corner. */
function BoxIcon() {
  return (
    <svg viewBox="0 0 34 34" className="size-full">
      <path d="M2 4h23v21H2z" className="fill-ice/15 stroke-ice" />
      <path
        d="m20 16 0 15 3.7-3.4 2.6 5.6 2.7-1.2-2.6-5.5 5-.4z"
        className="fill-white stroke-void"
      />
    </svg>
  );
}

type SignProps = { icon: ReactNode; className?: string; children: ReactNode };

/** One thing seen on the board, and what it means. */
function Sign({ icon, className = "", children }: SignProps) {
  return (
    <li className={`flex items-center gap-2.5 ${className}`}>
      <span aria-hidden className="size-8.5 shrink-0">
        {icon}
      </span>
      <span className="leading-tight">{children}</span>
    </li>
  );
}

const noChanges = () => () => {};

/**
 * The key held for a shortcut. The planner takes Ctrl on a Mac too, though
 * nobody there looks for it. The server does not know which one it is.
 */
function useModKey(): string {
  return useSyncExternalStore(
    noChanges,
    () => (navigator.userAgent.includes("Macintosh") ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );
}

type HelpProps = {
  /** The first round anybody can deploy to a flank. */
  openRound: number;
  /** How many metres one side of a grid square is. */
  metres: number;
  /** The unit the squads are drawn with. */
  unit: StageUnit;
};

/** What the signs on the board mean, and the keys that work on it. */
export function Help({ openRound, metres, unit }: HelpProps) {
  const mod = useModKey();
  const shortcuts: { keys: string[]; click?: boolean; does: string }[] = [
    { keys: ["Esc"], does: "Deselect" },
    { keys: ["R"], does: "Turn" },
    { keys: ["Del"], does: "Remove" },
    { keys: ["↑", "↓", "←", "→"], does: "Move" },
    { keys: ["Shift"], click: true, does: "Add" },
    { keys: [mod, "A"], does: "Pick all" },
    { keys: [mod, "Z"], does: "Undo" },
  ];

  return (
    // Dashed and with nothing behind it, where the panels with something to
    // press are solid: this one is only to read.
    <section
      aria-label="Good to Know"
      className="border border-dashed border-edge p-4"
    >
      <h2 className="mb-3.5 font-display text-sm text-ice uppercase">
        Good to Know
      </h2>
      <div className="@container">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-3.5 @[42rem]:grid-cols-4">
          <Sign icon={<RingIcon />}>Range</Sign>
          <Sign icon={<RingIcon dashed />}>Range against aircraft</Sign>
          <Sign icon={<SquadIcon side="yours" unit={unit} />}>Your squad</Sign>
          <Sign icon={<SquadIcon side="enemy" unit={unit} />}>Enemy squad</Sign>
          <Sign icon={<SquareIcon />}>1 square = {metres} m</Sign>
          <Sign icon={<FlanksIcon />}>Flanks: from round {openRound}</Sign>
          <Sign
            icon={
              <span
                className={`block size-full border-2 border-yellow-300 ${NO_ROOM}`}
              />
            }
          >
            No room here
          </Sign>
          <Sign icon={<BoxIcon />} className={WITH_MOUSE}>
            Drag to pick several
          </Sign>
        </ul>

        <ul
          aria-label="Keyboard shortcuts"
          className={`mt-4 flex flex-wrap gap-x-4 gap-y-2.5 border-t border-edge/50 pt-3.5 ${WITH_MOUSE}`}
        >
          {shortcuts.map(({ keys, click, does }) => (
            <li key={does} className="flex items-center gap-1.5">
              <span className="flex gap-0.5">
                {keys.map((key) => (
                  <kbd
                    key={key}
                    className="grid h-7 min-w-7.5 place-items-center border border-b-3 border-edge bg-panel px-2 font-sans text-sm font-semibold text-white"
                  >
                    {key}
                  </kbd>
                ))}
              </span>
              {click && <span className="text-white">+ click</span>}
              {does}
            </li>
          ))}
          <li className="sr-only">
            Enter on a squad goes to its controls, and Escape comes back.
          </li>
        </ul>
      </div>
    </section>
  );
}
