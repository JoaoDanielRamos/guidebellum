import { inListOrder } from "@/lib/board/army-purchases";
import { withBuilt } from "@/lib/board/changes";
import type { Army, Kit, Side } from "@/lib/board/layout";
import type { Catalog } from "@/lib/board/layout-text";
import type { BoardUnit } from "@/lib/board/types";
import { WALL, type WallSpot } from "@/lib/board/walls";
import { track, type LoadoutChange } from "@/lib/site/analytics";
import { toggled } from "@/lib/site/toggled";
import type { BoardLayout } from "./use-board-layout";
import type { Hand } from "./use-hand";

/**
 * What the squads, their units and the two armies are given: a level, an
 * item, tech and reinforcements for what is in hand, and the purchases and
 * the wall of a whole side. Each change is counted.
 */
export function useLoadout(
  { layout, commit }: BoardLayout,
  { held, outfit, keepOnly }: Hand,
  catalog: Catalog,
) {
  const { armies, built } = layout;

  const trackChange = (side: Side, change: LoadoutChange) =>
    track("board_loadout_updated", { board_id: layout.board, side, ...change });

  const setArmy = (side: Side, change: Partial<Army>) =>
    commit({ armies: { ...armies, [side]: { ...armies[side], ...change } } });

  /** The tech and the reinforcements every squad of a unit has on one side. */
  function kitOf(side: Side, unit: BoardUnit): Kit {
    return armies[side].kits[unit.slug] ?? { techs: [], reinforcements: [] };
  }

  function setLevel(level: number) {
    const changed = outfit({ level });
    if (!changed) return;

    trackChange(changed.side, {
      category: "level",
      unit_slug: changed.squad.unit,
      level,
    });
  }

  /** A squad carries one item, so another takes its place. */
  function toggleItem(id: string) {
    const on = held?.squad.item !== id;
    const changed = outfit({ item: on ? id : undefined });
    if (!changed) return;

    trackChange(changed.side, {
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
    const kit = { ...kitOf(side, unit), ...change };
    setArmy(side, { kits: { ...armies[side].kits, [unit.slug]: kit } });
  }

  function toggleTech(id: string) {
    if (!held) return;

    const { techs } = kitOf(held.side, held.unit);
    const on = !techs.includes(id);
    if (on && techs.length >= held.unit.techSlots) return;

    setKit({ techs: toggled(techs, id) });
    trackChange(held.side, {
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
    trackChange(held.side, {
      category: "reinforcement",
      unit_slug: held.unit.slug,
      option: id,
      on: !reinforcements.includes(id),
    });
  }

  /** Gives an army these purchases in place of the ones it had. */
  function setPurchases(side: Side, purchases: Army["purchases"]) {
    const had = armies[side].purchases;
    const changed = catalog.purchases.filter(
      ({ id }) => (purchases[id] ?? 0) !== (had[id] ?? 0),
    );
    if (changed.length === 0) return;

    setArmy(side, { purchases: inListOrder(catalog.purchases, purchases) });
    for (const { id } of changed) {
      trackChange(side, {
        category: "army_upgrade",
        option: id,
        times: purchases[id] ?? 0,
      });
    }
  }

  /**
   * Stands a side's wall on a spot, or takes it down where none is given. A
   * squad cannot stand on a wall, so one in the way goes off the board.
   */
  function setWall(side: Side, spot?: WallSpot) {
    const { ids, reversed } = built[side];
    const wasUp = ids.includes(WALL);
    const isUp = spot !== undefined;
    const turns = isUp && spot.reversed !== reversed;
    if (isUp === wasUp && !turns) return;

    const next = withBuilt(
      layout,
      side,
      { ids: isUp ? [WALL] : [], reversed: spot?.reversed ?? reversed },
      catalog,
    );
    keepOnly(next.squads);
    commit(next);

    if (isUp !== wasUp) {
      trackChange(side, { category: "building", option: WALL, on: isUp });
    }
    if (turns) {
      trackChange(side, {
        category: "building",
        option: "reversed",
        on: spot.reversed,
      });
    }
  }

  return {
    kitOf,
    setLevel,
    toggleItem,
    toggleTech,
    toggleReinforcement,
    setPurchases,
    setWall,
  };
}
