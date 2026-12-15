import { BoardOption } from "@/components/board/board-option";
import { SwapIcon } from "@/components/ui/icons";
import { StepButton } from "@/components/ui/step-button";
import type { Building } from "@/lib/board/boards";
import type { Built, Side } from "@/lib/board/placement";

const SIDES: { side: Side; label: string; name: string; tone: string }[] = [
  { side: "yours", label: "Yours", name: "Your buildings", tone: "text-white" },
  {
    side: "enemy",
    label: "Enemy",
    name: "Enemy buildings",
    tone: "text-red-300",
  },
];

/** What a building's tooltip says: the game's words, then its numbers. */
function tell({ description, range, sells }: Building): string {
  return [
    description,
    ...(range ? [`Fires ${range} m, at ground units only.`] : []),
    `Sells for ${sells}.`,
  ].join(" ");
}

type BoardBuildingsProps = {
  /** The wall, then the cannons. */
  buildings: Building[];
  built: Record<Side, Built>;
  /** Set on a board where the game can deal the buildings either way round. */
  reversible: boolean;
  /** Puts a building up, or takes it down. */
  onToggle: (side: Side, building: Building) => void;
  /** Stands a player's buildings the other way round. */
  onReverse: (side: Side) => void;
};

/**
 * The buildings each player has standing beyond the two towers. A match
 * starts both players with the same ones, and either can sell them, so each
 * side has its own.
 */
export function BoardBuildings({
  buildings,
  built,
  reversible,
  onToggle,
  onReverse,
}: BoardBuildingsProps) {
  return (
    // The tooltips open over this block, not over the frame it is in.
    <section aria-label="Buildings" className="relative flex flex-col gap-2">
      <h2 className="font-display text-sm text-ice uppercase">Buildings</h2>

      {SIDES.map(({ side, label, name, tone }) => {
        const { ids } = built[side];

        return (
          <div
            key={side}
            role="group"
            aria-label={name}
            className="flex items-center gap-1.5"
          >
            <p className={`mr-auto ${tone}`}>{label}</p>
            {buildings.map((building) => (
              <BoardOption
                key={building.id}
                name={building.name}
                description={tell(building)}
                icon={building.icon}
                art="picture"
                side={side}
                pressed={ids.includes(building.id)}
                tip="over"
                onToggle={() => onToggle(side, building)}
              />
            ))}
            {reversible && (
              <StepButton
                label={`${name} the other way round`}
                disabled={ids.length === 0}
                onClick={() => onReverse(side)}
              >
                <SwapIcon className="size-4" />
              </StepButton>
            )}
          </div>
        );
      })}
    </section>
  );
}
