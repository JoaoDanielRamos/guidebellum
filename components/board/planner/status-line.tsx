import { RunningNumber } from "@/components/ui/running-number";
import { footprintOf } from "@/lib/board/placement";
import { ringsOf, type Reach } from "@/lib/board/reach";
import { BUTTON } from "./buttons";
import type { Hand } from "./use-hand";

/**
 * How far a squad reaches, for the line above the board. Each way of saying
 * it is short enough to leave the line as tall as it was, or the board
 * would move under the finger that picked the squad.
 */
function ReachWords({ reach }: { reach?: Reach }) {
  if (!reach) return " and fights in melee.";

  const [first, second] = ringsOf(reach);

  return (
    <>
      {" "}
      and reaches <RunningNumber value={first.metres} /> m
      {second ? (
        <>
          , or <RunningNumber value={second.metres} /> m against aircraft.
        </>
      ) : first.against === "ground" ? (
        ", ground units only."
      ) : (
        ", the ring around it."
      )}
    </>
  );
}

type StatusLineProps = {
  hand: Hand;
  /** How far the squad that is picked reaches. */
  reach?: Reach;
  /** Whether the board has no squads. */
  empty: boolean;
};

/**
 * What is in hand and what to do with it, over the board, with the buttons
 * that act on it.
 *
 * It is as tall whatever it says. If it grew as a squad was picked, the board
 * would move under the finger that picked it.
 */
export function StatusLine({ hand, reach, empty }: StatusLineProps) {
  const { armedUnit, group, picked, pickedUnit, pickedSide } = hand;
  const { turns, turn, disarm, remove } = hand;

  return (
    <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:gap-4">
      <p className="min-h-[2lh] sm:min-h-0">
        {armedUnit ? (
          <>
            Placing <span className="text-white">{armedUnit.name}</span>. Pick a
            square to set a squad down.
          </>
        ) : group.length > 1 ? (
          <>
            <span className="text-white">{group.length} squads</span>
            <span className="text-text-dim">
              {" "}
              picked. Drag one or use the arrows to move them together.
            </span>
          </>
        ) : picked && pickedUnit ? (
          <>
            <span className="text-white">
              {pickedSide === "enemy" && "Enemy "}
              {pickedUnit.name}
            </span>
            <span className="text-text-dim">
              {" "}
              takes {footprintOf(pickedUnit, picked.turned).columns}×
              {footprintOf(pickedUnit, picked.turned).rows} squares
              <ReachWords reach={reach} />
            </span>
          </>
        ) : (
          <span className="text-text-dim">
            {empty
              ? "Pick a unit, then a square to set its squad down."
              : "Drag a squad to move it, or drag over several to pick them."}
          </span>
        )}
      </p>

      <div className="flex gap-1.5 xl:ml-auto">
        <button
          type="button"
          aria-disabled={!turns}
          onClick={turn}
          className={BUTTON}
        >
          Turn <kbd className="font-sans text-text-dim">R</kbd>
        </button>
        {armedUnit ? (
          <button type="button" onClick={disarm} className={BUTTON}>
            Done <kbd className="font-sans text-text-dim">Esc</kbd>
          </button>
        ) : (
          <button
            type="button"
            aria-disabled={group.length === 0}
            onClick={remove}
            className={BUTTON}
          >
            Remove <kbd className="font-sans text-text-dim">Del</kbd>
          </button>
        )}
      </div>
    </div>
  );
}
