import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { SIDE_LOOK } from "@/components/board/board-look";
import { at } from "@/components/board/stage/stage-area";
import { CloseIcon, SwapIcon } from "@/components/ui/icons";
import type { Side } from "@/lib/board/layout";
import type { Wall, WallSpot } from "@/lib/board/walls";

/** A building of several pieces: as them, side by side on its squares. */
export function Pieces({ count, side }: { count: number; side: Side }) {
  return Array.from({ length: count }, (_, piece) => (
    <span
      key={piece}
      className={`flex-1 border ${SIDE_LOOK[side].wall.page}`}
    />
  ));
}

const LOOK: Record<Side, { whose: string; spot: string; add: string }> = {
  yours: {
    whose: "Your",
    spot: "border-sky/70",
    add: "border-sky/70 text-sky",
  },
  enemy: {
    whose: "Enemy",
    spot: "border-red-400/70",
    add: "border-red-400/70 text-red-200",
  },
};

const ACTION =
  "flex items-center gap-1.5 px-3 py-2 pointer-coarse:py-3 font-display text-xs whitespace-nowrap text-white uppercase hover:bg-signal-deep focus-visible:bg-signal-deep";

/** A press here is for the wall, and not for the board under it. */
const keep = (event: PointerEvent) => event.stopPropagation();

type StageWallProps = {
  wall: Wall;
  side: Side;
  /** How many pieces it is drawn as. */
  pieces: number;
  /** How many columns the stage has. */
  columns: number;
  /** Set while a unit is in hand: the board is then for setting it down. */
  inert: boolean;
  /** Stands it on a spot, or takes it down where none is given. */
  onChange: (spot?: WallSpot) => void;
};

/**
 * A player's wall on a board that is edited. Pointed at, tapped or pressed
 * from the keyboard, it offers to swap sides and to go. Taken down, it leaves
 * its outline, with a button that puts it back.
 */
export function StageWall({
  wall: { isUp, spot, spots },
  side,
  pieces,
  columns,
  inert,
  onChange,
}: StageWallProps) {
  const block = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<false | "pointed" | "pressed">(false);
  const { whose, spot: outline, add } = LOOK[side];
  const other = spots.find((another) => another !== spot);
  const offers = open !== false && isUp && !inert;

  // A finger does not leave the wall as a pointer does, so a tap anywhere else
  // puts the two buttons away.
  useEffect(() => {
    if (!open) return;

    // On a phone the board is wider than the screen, and may hide part of
    // them. Pointing alone moves nothing.
    if (open === "pressed") {
      actions.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }

    const onElsewhere = (event: Event) => {
      if (!block.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onElsewhere, true);

    return () => document.removeEventListener("pointerdown", onElsewhere, true);
  }, [open]);

  /** The button pressed goes, so focus moves to the wall's own. */
  function change(next?: WallSpot) {
    main.current?.focus();
    setOpen(false);
    onChange(next);
  }

  // The planner takes these keys for the squads that are picked. Pressed
  // here, they are for the wall and go no further.
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && offers) {
      main.current?.focus();
      setOpen(false);
    } else if (isUp && (event.key === "Delete" || event.key === "Backspace")) {
      event.preventDefault();
      change();
    } else {
      return;
    }
    event.stopPropagation();
  }

  return (
    <div
      ref={block}
      style={at(spot.area)}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setOpen("pointed");
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setOpen(false);
      }}
      onPointerDown={keep}
      onPointerUp={keep}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={onKeyDown}
      // Swapped, it slides to its other side.
      className={`absolute transition-[left] duration-200 ease-out motion-reduce:transition-none ${
        offers ? "z-40" : ""
      } ${inert || !isUp ? "pointer-events-none" : ""}`}
    >
      {!isUp && (
        <span
          aria-hidden
          className={`absolute inset-0 border border-dashed ${outline} ${inert ? "invisible" : ""}`}
        />
      )}

      {/* One button for both, so that focus stays on it as the wall goes and
          comes back. A square is small under a finger, so it answers a little
          way out from itself. */}
      <button
        ref={main}
        type="button"
        aria-label={
          isUp
            ? `${whose} Defensive Wall${other ? `, ${spot.name.toLowerCase()}` : ""}`
            : `Put ${whose.toLowerCase()} wall back`
        }
        aria-expanded={isUp ? offers : undefined}
        aria-keyshortcuts={isUp ? "Delete" : undefined}
        onClick={() => (isUp ? setOpen("pressed") : change(spot))}
        className={`absolute before:absolute before:-inset-1 pointer-coarse:before:-inset-3 ${
          isUp
            ? "inset-0 flex outline-offset-2 outline-white focus-visible:outline-2 aria-expanded:outline-2"
            : `top-1/2 left-1/2 -translate-1/2 border bg-void px-1.5 py-0.5 text-sm leading-none whitespace-nowrap hover:text-white ${add} ${
                inert ? "invisible" : "pointer-events-auto"
              }`
        }`}
      >
        {isUp ? <Pieces count={pieces} side={side} /> : "+ Wall"}
      </button>

      {offers && (
        // It opens towards the middle of the board, whose edge would cut it.
        <div
          ref={actions}
          className={`absolute top-[calc(100%+0.5rem)] flex divide-x divide-edge border border-edge-bright bg-void shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.6)] before:absolute before:inset-x-0 before:bottom-full before:h-3 ${
            spot.area.column < columns / 2 ? "left-0" : "right-0"
          }`}
        >
          {other && (
            <button
              type="button"
              onClick={() => change(other)}
              className={ACTION}
            >
              <SwapIcon className="size-3.5" />
              Swap Side
            </button>
          )}
          <button type="button" onClick={() => change()} className={ACTION}>
            <CloseIcon className="size-3.5" />
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
