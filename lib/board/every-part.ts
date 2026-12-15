import type { Board } from "@/lib/board/types";
import boardsData from "../../data/boards.json" with { type: "json" };
import { isStarting, type Layout, type Side, type Squad } from "./layout.ts";
import { sideOf } from "./placement.ts";

/**
 * A board with one of everything a board can hold, as its code. It was laid out
 * once in the planner: two of the player's units, one of them at level 3 with
 * an item, two techs and a reinforcement, an army upgrade taken twice and a
 * tower upgrade from each center; an enemy squad with an item, a tech and a
 * reinforcement, and an army upgrade; a cannon changed for the other; and Your
 * Plan with two specialists, two lineups, a power and a support card.
 *
 * Whatever reads a board has to come out with all of it. A new kind of thing
 * a board can hold adds its part to `PARTS`, and one of it to a new code here.
 */
export const EVERY_PART =
  "2BwAYcFBghwBFIDhcRRoAIbAE4RwJAAMVCpTjgl1oOKCiLHcEEeEBDQ";

/** Everything a board can hold that a reader of it could drop. */
export const PARTS = [
  "squads",
  "levels",
  "items",
  "yours.techs",
  "yours.reinforcements",
  "yours.purchases",
  "enemy.techs",
  "enemy.reinforcements",
  "enemy.items",
  "enemy.purchases",
  "built",
  "yourPlan.specialists",
  "yourPlan.lineups",
  "yourPlan.reinforcements",
] as const;

export type LayoutPart = (typeof PARTS)[number];

const boards = boardsData.boards as Board[];

/**
 * What a layout has in each part, each thing as a word of its own: a squad with
 * where it stands, a level or an item with its squad, a tech or a reinforcement
 * with its unit, an army purchase with how many times it was taken. `items` are
 * the player's own, and so are `levels` whoever the squad belongs to.
 */
export function partsIn(layout: Layout): Record<LayoutPart, string[]> {
  const seat = boards
    .find(({ id }) => id === layout.board)
    ?.seats.find(({ id }) => id === layout.seat);
  const whose = (squad: Squad): Side => (seat ? sideOf(seat, squad) : "yours");

  const at = ({ unit, column, row, turned }: Squad) =>
    `${unit}.${column}.${row}${turned ? "t" : ""}`;
  const items = (side: Side) =>
    layout.squads.flatMap((squad) =>
      squad.item && whose(squad) === side ? `${at(squad)}.${squad.item}` : [],
    );
  const kits = (side: Side, part: "techs" | "reinforcements") =>
    Object.entries(layout.armies[side].kits).flatMap(([unit, kit]) =>
      kit[part].map((id) => `${unit}.${id}`),
    );
  const army = (side: Side) =>
    Object.entries(layout.armies[side].purchases).flatMap(([id, times]) =>
      times > 0 ? `${id}.${times}` : [],
    );

  return {
    squads: layout.squads.map(at),
    levels: layout.squads.flatMap((squad) =>
      (squad.level ?? 1) > 1 ? `${at(squad)}.${squad.level}` : [],
    ),
    items: items("yours"),
    "yours.techs": kits("yours", "techs"),
    "yours.reinforcements": kits("yours", "reinforcements"),
    "yours.purchases": army("yours"),
    "enemy.techs": kits("enemy", "techs"),
    "enemy.reinforcements": kits("enemy", "reinforcements"),
    "enemy.items": items("enemy"),
    "enemy.purchases": army("enemy"),
    // The buildings a board starts with are no part of a layout: only a
    // change to them is.
    built: (["yours", "enemy"] as const).flatMap((side) => {
      const { ids, reversed } = layout.built[side];

      return isStarting(ids) && !reversed
        ? []
        : `${side}.${[...ids].sort().join("+")}${reversed ? ".reversed" : ""}`;
    }),
    "yourPlan.specialists": layout.yourPlan.specialists,
    "yourPlan.lineups": layout.yourPlan.lineups,
    "yourPlan.reinforcements": layout.yourPlan.reinforcements,
  };
}

/** The parts of which `before` has something that `after` has not. */
export function lostParts(before: Layout, after: Layout): LayoutPart[] {
  const had = partsIn(before);
  const has = partsIn(after);

  return PARTS.filter((name) =>
    had[name].some((thing) => !has[name].includes(thing)),
  );
}
