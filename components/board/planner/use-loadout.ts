import { withoutOrphans } from "@/lib/board/army-purchases";
import { withBuilding, withBuilt } from "@/lib/board/changes";
import type { Built, Kit, Side } from "@/lib/board/layout";
import type { Catalog } from "@/lib/board/layout-text";
import type { ArmyPurchase, BoardUnit, Building } from "@/lib/board/types";
import { toggled } from "@/lib/game/loadout";
import { track } from "@/lib/site/analytics";
import type { BoardLayout } from "./use-board-layout";
import type { Hand } from "./use-hand";

/**
 * What the squads, their units and the two armies are given: a level, an
 * item, tech and reinforcements for what is in hand, and the purchases and
 * the buildings of a whole side. Each change is counted.
 */
export function useLoadout(
  { layout, commit }: BoardLayout,
  { held, outfit, armed, picked, keepOnly }: Hand,
  catalog: Catalog,
) {
  const { armies, built } = layout;
  const board_id = layout.board;

  /** The tech and the reinforcements every squad of a unit has on one side. */
  function kitOf(side: Side, unit: BoardUnit): Kit {
    return armies[side].kits[unit.slug] ?? { techs: [], reinforcements: [] };
  }

  function setLevel(level: number) {
    const changed = outfit({ level });
    if (!changed) return;

    track("board_loadout_updated", {
      board_id,
      side: changed.side,
      category: "level",
      unit_slug: changed.squad.unit,
      level,
    });
  }

  /** A squad carries one item, so another takes its place. */
  function toggleItem(id: string) {
    const on = (armed ?? picked)?.item !== id;
    const changed = outfit({ item: on ? id : undefined });
    if (!changed) return;

    track("board_loadout_updated", {
      board_id,
      side: changed.side,
      category: "item",
      unit_slug: changed.squad.unit,
      option: id,
      on,
    });
  }

  /** Changes the kit of the unit in hand, for every squad of it on its side. */
  function setKit(change: Partial<Kit>) {
    if (!held) return;

    const { side, unit } = held;
    const army = armies[side];
    const kit = { ...kitOf(side, unit), ...change };
    commit({
      armies: {
        ...armies,
        [side]: { ...army, kits: { ...army.kits, [unit.slug]: kit } },
      },
    });
  }

  function toggleTech(id: string) {
    if (!held) return;

    const { techs } = kitOf(held.side, held.unit);
    const on = !techs.includes(id);
    if (on && techs.length >= held.unit.techSlots) return;

    setKit({ techs: toggled(techs, id) });
    track("board_loadout_updated", {
      board_id,
      side: held.side,
      category: "tech",
      unit_slug: held.unit.slug,
      option: id,
      on,
    });
  }

  function toggleReinforcement(id: string) {
    if (!held) return;

    const { reinforcements } = kitOf(held.side, held.unit);
    setKit({ reinforcements: toggled(reinforcements, id) });
    track("board_loadout_updated", {
      board_id,
      side: held.side,
      category: "reinforcement",
      unit_slug: held.unit.slug,
      option: id,
      on: !reinforcements.includes(id),
    });
  }

  function setPurchase(side: Side, purchase: ArmyPurchase, times: number) {
    const army = armies[side];
    commit({
      armies: {
        ...armies,
        [side]: {
          ...army,
          // A II that was bought after the one taken off goes with it.
          purchases: withoutOrphans({
            ...army.purchases,
            [purchase.id]: times,
          }),
        },
      },
    });
    track("board_loadout_updated", {
      board_id,
      side,
      category: "army_upgrade",
      option: purchase.id,
      times,
    });
  }

  /**
   * A squad cannot stand on a building, so one in the way goes off the board.
   */
  function setBuilt(side: Side, change: Partial<Built>) {
    const next = withBuilt(layout, side, change, catalog);

    keepOnly(next.squads);
    commit(next);
  }

  function toggleBuilding(side: Side, building: Building) {
    const { ids } = built[side];

    setBuilt(side, { ids: withBuilding(ids, building, catalog) });
    track("board_loadout_updated", {
      board_id,
      side,
      category: "building",
      option: building.id,
      on: !ids.includes(building.id),
    });
  }

  function reverseBuildings(side: Side) {
    const reversed = !built[side].reversed;

    setBuilt(side, { reversed });
    track("board_loadout_updated", {
      board_id,
      side,
      category: "building",
      option: "reversed",
      on: reversed,
    });
  }

  return {
    kitOf,
    setLevel,
    toggleItem,
    toggleTech,
    toggleReinforcement,
    setPurchase,
    toggleBuilding,
    reverseBuildings,
  };
}

export type BoardOutfitting = ReturnType<typeof useLoadout>;
