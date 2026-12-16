import Image from "next/image";
import { glowOf, SIDE_LOOK, TOWER } from "@/components/board/board-look";
import { at } from "@/components/board/stage/stage-area";
import { SIDES } from "@/lib/board/layout";
import type { Standing } from "@/lib/board/placement";
import type { Seat } from "@/lib/board/types";
import { CENTER_NAMES } from "@/lib/game/centers";

/** The two core buildings, by the names the game gives them. */
const TOWERS = {
  "command-center": {
    name: CENTER_NAMES.command,
    image: "/site/command-center.png",
  },
  "research-center": {
    name: CENTER_NAMES.research,
    image: "/site/research-center.png",
  },
};

type StageBuildingsProps = {
  seat: Seat;
  /** The buildings that stand, beyond the towers. */
  buildings: Standing[];
  /** Looked at, the pictures are sent as the files they are. */
  readOnly: boolean;
};

/** The two towers of each player, and the buildings beside them. */
export function StageBuildings({
  seat,
  buildings,
  readOnly,
}: StageBuildingsProps) {
  return (
    <>
      {SIDES.map((side) =>
        (side === "yours" ? seat.towers : seat.enemyTowers).map((tower) => {
          const name = `${side === "yours" ? "Your" : "Enemy"} ${TOWERS[tower.kind].name}`;

          return (
            <div key={`${side} ${tower.kind}`}>
              <div
                aria-hidden
                style={at(glowOf(tower))}
                className={`pointer-events-none absolute rounded-full ${SIDE_LOOK[side].glow.page}`}
              />
              <div
                title={name}
                style={at(tower)}
                className={`absolute overflow-hidden border-2 shadow-[0_0_0_1px_var(--color-void)] ${TOWER.plate.page}`}
              >
                <Image
                  src={TOWERS[tower.kind].image}
                  alt={name}
                  width={256}
                  height={256}
                  sizes="2.25rem"
                  unoptimized={readOnly}
                  draggable={false}
                  className={`size-full object-contain ${TOWER.image.page}`}
                />
              </div>
            </div>
          );
        }),
      )}

      {buildings.map(({ building, side, area }) => {
        const name = `${side === "yours" ? "Your" : "Enemy"} ${building.name}`;

        // One of several pieces is drawn as them, side by side on its squares.
        return building.blocks > 1 ? (
          <div
            key={`${side} ${building.site}`}
            role="img"
            aria-label={name}
            title={name}
            style={at(area)}
            className="absolute flex"
          >
            {Array.from({ length: building.blocks }, (_, block) => (
              <span
                key={block}
                className={`flex-1 border ${SIDE_LOOK[side].wall.page}`}
              />
            ))}
          </div>
        ) : (
          <div
            key={`${side} ${building.site}`}
            title={name}
            style={at(area)}
            className={`absolute overflow-hidden border-2 shadow-[0_0_0_1px_var(--color-void)] ${SIDE_LOOK[side].building.page}`}
          >
            <Image
              src={building.icon}
              alt={name}
              width={174}
              height={174}
              sizes="2.25rem"
              quality={90}
              unoptimized={readOnly}
              draggable={false}
              className="size-full object-cover"
            />
          </div>
        );
      })}
    </>
  );
}
