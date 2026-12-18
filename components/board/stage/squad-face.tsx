import Image from "next/image";
import { LARGEST_SQUARE } from "@/components/board/stage/stage-area";
import { ICON_GROUND } from "@/components/ui/icon-ground";
import type { Side, Squad } from "@/lib/board/layout";
import type { BoardUnit } from "@/lib/board/types";
import type { Item } from "@/lib/game/items";

/**
 * What the stage draws of a unit: its name, its picture, its shape and the
 * items it can carry.
 */
export type StageUnit = Pick<
  BoardUnit,
  "slug" | "name" | "thumbnail" | "formation"
> & { items: Pick<Item, "id" | "name" | "icon">[] };

/** The item a squad carries, if its unit can carry it. */
export function itemOf(unit: StageUnit, { item }: Pick<Squad, "item">) {
  return unit.items.find(({ id }) => id === item);
}

/**
 * A squad as it shows on the board: the unit's portrait, the one the roster
 * has, whole and as wide as the squad's short side. The portrait is what a
 * unit is known by, so nothing is drawn over it. The squares a long squad
 * has left over show the same picture out of focus and darkened, which keeps
 * the unit's colours from end to end and leaves the portrait the one thing
 * to look at.
 *
 * `asIs` has the file itself sent, where the page shows the same file
 * elsewhere at about its own size.
 */
export function SquadFace({ unit, asIs }: { unit: StageUnit; asIs?: boolean }) {
  const { columns, rows } = unit.formation.footprint;
  const shortSide = Math.min(columns, rows);
  const portrait = {
    src: unit.thumbnail,
    width: 174,
    height: 174,
    unoptimized: asIs,
    sizes: `${shortSide * LARGEST_SQUARE}rem`,
    draggable: false,
  };

  // The face keeps to the squad, so a tab can stand out of the squad's edge.
  return (
    <span className="absolute inset-0 overflow-hidden">
      {columns !== rows && (
        <Image
          {...portrait}
          alt=""
          className="absolute inset-0 size-full max-w-none scale-150 object-cover blur-xs brightness-65 saturate-150"
        />
      )}
      <Image
        {...portrait}
        alt=""
        style={{ width: `calc(var(--cell) * ${shortSide})` }}
        className={`absolute top-1/2 left-1/2 aspect-square max-w-none -translate-1/2 object-cover ${
          columns !== rows ? "shadow-[0_0_0_1px_rgb(0_0_0/0.55)]" : ""
        }`}
      />
    </span>
  );
}

/**
 * A squad's level above the first, in its corner, as large as a square allows.
 */
export function LevelBadge({ level = 1 }: { level?: number }) {
  if (level <= 1) return null;

  return (
    <span className="absolute right-0 bottom-0 z-10 grid min-w-(--cell) place-items-center bg-void/85 px-px text-[length:calc(var(--cell)*0.85)] leading-none font-semibold text-credit-soft tabular-nums">
      {level}
    </span>
  );
}

/**
 * The item a squad carries, on a gold-edged tab over the squad's first column,
 * so which squads carry one shows at a glance and nothing covers the portrait.
 * Where something stands right above, or the squad is on the board's top row,
 * the tab is tucked into the squad's corner instead.
 */
export function ItemMark({ icon, tucked }: { icon?: string; tucked: boolean }) {
  if (!icon) return null;

  return (
    <span
      // The tab lines up with the squad's outer edge, so it keeps to one square.
      className={`pointer-events-none absolute z-10 w-(--cell) border border-credit-soft p-px ${ICON_GROUND.item.ground} ${
        tucked
          ? "top-0 left-px h-(--cell) border-t-0"
          : "bottom-[calc(100%+1px)] -left-px h-[calc(var(--cell)*0.95)] border-b-0"
      }`}
    >
      <Image
        src={icon}
        alt=""
        width={128}
        height={128}
        unoptimized
        draggable={false}
        className={`size-full ${ICON_GROUND.item.image}`}
      />
    </span>
  );
}

/**
 * What a squad is called: whose it is, its unit and its level above the first.
 */
export function nameOf(
  unit: StageUnit,
  { level = 1 }: Squad,
  side: Side,
): string {
  return `${side === "enemy" ? "Enemy " : ""}${unit.name}${
    level > 1 ? `, level ${level}` : ""
  }`;
}
