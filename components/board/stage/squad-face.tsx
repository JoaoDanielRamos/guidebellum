import Image from "next/image";
import { LARGEST_SQUARE } from "@/components/board/stage/stage-area";
import type { Side, Squad } from "@/lib/board/layout";
import type { BoardUnit } from "@/lib/board/types";

/** What the stage draws of a unit: its name, its picture and its shape. */
export type StageUnit = Pick<
  BoardUnit,
  "slug" | "name" | "thumbnail" | "formation"
>;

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
    quality: 90,
    draggable: false,
  };

  return (
    <>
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
    </>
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
