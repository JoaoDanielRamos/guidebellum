import { SIDE_HEADING } from "@/components/board/board-look";
import { SIDES, type Side } from "@/lib/board/layout";
import type { Building } from "@/lib/board/types";
import type { Wall, WallSpot } from "@/lib/board/walls";
import { Tooltip } from "@/components/ui/tooltip";

const LOOK: Record<Side, { name: string; chosen: string }> = {
  yours: { name: "Your wall", chosen: "aria-pressed:bg-signal" },
  enemy: { name: "Enemy wall", chosen: "aria-pressed:bg-red-800" },
};

type BoardWallsProps = {
  /** What the game says of a wall. */
  building: Building;
  walls: Record<Side, Wall>;
  /** Stands a side's wall on a spot, or takes it down where none is given. */
  onChange: (side: Side, spot?: WallSpot) => void;
};

/**
 * Where each player's wall stands. A match starts both players with one, and
 * either can sell it, so each side has its own switch: a name for each spot,
 * and Off. The wall itself can be changed on the board as well. See
 * `StageWall`.
 */
export function BoardWalls({ building, walls, onChange }: BoardWallsProps) {
  return (
    // The tooltip opens over this block, not over the frame it is in.
    <section aria-label="Walls" className="relative flex flex-col gap-2">
      <Tooltip
        title={building.name}
        content={`${building.description} No squad can stand on it. Sells for ${building.sells}.`}
        placement="over"
        className="self-start"
      >
        <h2 className="font-display text-sm text-ice uppercase">Walls</h2>
      </Tooltip>

      {SIDES.map((side) => {
        const { label, tone } = SIDE_HEADING[side];
        const { name, chosen } = LOOK[side];
        const { isUp, spot: current, spots } = walls[side];

        const choice = (text: string, isChosen: boolean, spot?: WallSpot) => (
          <button
            key={text}
            type="button"
            aria-pressed={isChosen}
            onClick={() => onChange(side, spot)}
            className={`px-2 py-1.5 font-display text-xs text-text-dim uppercase transition-colors hover:text-white aria-pressed:text-white ${
              spot ? chosen : "aria-pressed:bg-edge/60"
            }`}
          >
            {text}
          </button>
        );

        return (
          <div key={side} className="flex items-center justify-between gap-2">
            <p className={tone}>{label}</p>
            <div
              role="group"
              aria-label={name}
              className="flex divide-x divide-edge border border-edge"
            >
              {spots.map((spot) =>
                choice(spot.name, isUp && spot === current, spot),
              )}
              {choice("Off", !isUp)}
            </div>
          </div>
        );
      })}
    </section>
  );
}
