import { useState } from "react";
import type { Layout, Side, Squad } from "@/lib/board/layout";
import type { Catalog } from "@/lib/board/layout-text";
import {
  areasOf,
  firstFree,
  footprintOf,
  nextFree,
  nextShift,
  settle,
  shifted,
  sideOf,
  squadsOn,
  squadKey,
  type Shift,
} from "@/lib/board/placement";
import type { BoardUnit, Square } from "@/lib/board/types";
import { track } from "@/lib/site/analytics";
import type { BoardLayout } from "./use-board-layout";

/** A unit in hand, whose it is, and what its squad has or will have. */
type Held = {
  unit: BoardUnit;
  side: Side;
  squad: Pick<Squad, "unit" | "level" | "item">;
};

/**
 * What the player has in hand: a unit being set down, or the squads of the
 * board that are picked. All that is done with them goes through here, and so
 * does what takes squads off the board, for the hand to let go of them.
 *
 * Both are kept as text, and the objects are looked up again on every render.
 */
export function useHand(
  { layout, blocked, commit, undo, clear, startFresh }: BoardLayout,
  units: Catalog["units"],
) {
  const { on: board, at: seat, squads } = layout;

  // The unit being set down has the level and the item of its next squad.
  const [armed, setArmed] = useState<{
    unit: string;
    turned: boolean;
    level?: number;
    item?: string;
  }>();
  const [selected, setSelected] = useState<string[]>([]);

  const armedUnit = armed && units.get(armed.unit);
  // The squads that are picked. One alone has its controls and its range;
  // several move together and come off together.
  const group = squads.filter((squad) => selected.includes(squadKey(squad)));
  const groupKeys = group.map(squadKey);
  const picked = group.length === 1 ? group[0] : undefined;
  const pickedUnit = picked && units.get(picked.unit);
  const pickedSide = picked && sideOf(seat, picked);

  // The unit the Turn button and the R key act on, and whether turning it
  // changes anything: a square squad is the same either way.
  const subject = armedUnit ?? pickedUnit;
  const turns =
    subject !== undefined &&
    subject.formation.footprint.columns !== subject.formation.footprint.rows;
  // The unit in hand, with the army its tech and its reinforcements are
  // bought for. One being set down is the player's own until a squad of it
  // lands on the enemy's ground.
  const held: Held | undefined =
    armed && armedUnit
      ? { unit: armedUnit, side: "yours", squad: armed }
      : picked && pickedUnit && pickedSide
        ? { unit: pickedUnit, side: pickedSide, squad: picked }
        : undefined;

  function letGo() {
    setArmed(undefined);
    setSelected([]);
  }

  /** Lets go of the squads that are not on the board any more. */
  function keepOnly(left: Squad[]) {
    const keys = left.map(squadKey);
    setSelected(groupKeys.filter((key) => keys.includes(key)));
  }

  /**
   * Gives the squad in hand another level or item. A unit being set down has
   * no squad to change yet, so its next one is set down with it. Answers with
   * the squad of the board that was changed, if one was.
   */
  function outfit(
    change: Pick<Squad, "level"> | Pick<Squad, "item">,
  ): { squad: Squad; side: Side } | undefined {
    if (armed) {
      setArmed({ ...armed, ...change });
      return undefined;
    }
    if (!picked || !pickedSide) return undefined;

    commit({
      squads: squads.map((squad) =>
        squad === picked ? { ...picked, ...change } : squad,
      ),
    });
    return { squad: picked, side: pickedSide };
  }

  function toggleArmed(slug: string) {
    setArmed(armed?.unit === slug ? undefined : { unit: slug, turned: false });
    setSelected([]);
  }

  function place(square: Square) {
    if (!armed) return;

    const squad = { ...armed, column: square.column, row: square.row };
    commit({ squads: [...squads, squad] });
    // The next squad starts over, at the first level and with no item. One
    // that took them over unasked would reach further than its player thinks
    // it should. The tech and the reinforcements stay: they are the unit's.
    setArmed({ unit: armed.unit, turned: armed.turned });
    track("board_squad_placed", {
      board_id: board.id,
      unit_slug: squad.unit,
      side: sideOf(seat, squad),
    });
  }

  /**
   * For the keyboard: the squad goes to the first free place and is picked,
   * ready to be moved.
   */
  function drop(slug: string) {
    const unit = units.get(slug);
    const square =
      unit &&
      firstFree(
        seat,
        [...areasOf(squads, units), ...blocked],
        footprintOf(unit, false),
      );
    if (!square) return;

    setArmed(undefined);
    setSelected([squadKey(square)]);
    commit({ squads: [...squads, { unit: slug, ...square, turned: false }] });
    track("board_squad_placed", {
      board_id: board.id,
      unit_slug: slug,
      side: sideOf(seat, square),
    });
  }

  /** Puts `next` in the place of the picked squad, if it can stand there. */
  function change(next: Squad): boolean {
    if (!picked) return false;

    const others = squads.filter((squad) => squad !== picked);
    if (!settle(seat, others, units, next, blocked)) return false;

    setSelected([squadKey(next)]);
    commit({
      squads: squads.map((squad) => (squad === picked ? next : squad)),
    });
    return true;
  }

  /**
   * Moves squads together, and stays picked with them. As in the game, if
   * one of them cannot stand where it is going, none of them moves.
   */
  function move(keys: string[], by: Shift) {
    const moved = shifted(seat, squads, keys, units, by, blocked);
    if (moved.length === 0 || !moved.every(({ free }) => free)) return;

    const to = new Map(moved.map(({ from, to }) => [from, to]));
    setSelected(moved.map(({ to }) => squadKey(to)));
    commit({ squads: squads.map((squad) => to.get(squad) ?? squad) });

    if (moved.length === 1) {
      track("board_squad_moved", {
        board_id: board.id,
        unit_slug: moved[0].to.unit,
        side: sideOf(seat, moved[0].to),
      });
    } else {
      track("board_squads_moved", {
        board_id: board.id,
        squad_count: moved.length,
      });
    }
  }

  /** For the keyboard: moves what is picked one way. */
  function step(way: [number, number]) {
    if (group.length > 1) {
      // The group goes as far as it takes for every squad of it to be clear.
      const by = nextShift(seat, squads, groupKeys, units, way, blocked);
      if (by) move(groupKeys, by);
    } else if (picked && pickedUnit) {
      // One square, or as many as it takes to get past what is in the way.
      // That is how the keys reach a flank or the enemy's field.
      const others = squads.filter((squad) => squad !== picked);
      const to = nextFree(
        seat,
        [...areasOf(others, units), ...blocked],
        { ...picked, ...footprintOf(pickedUnit, picked.turned) },
        way,
      );
      if (to) change({ ...picked, ...to });
    }
  }

  /**
   * Picks every squad of the player's own, or of the enemy's when the squads
   * picked are all the enemy's.
   */
  function selectAll() {
    const side =
      group.length > 0 &&
      group.every((squad) => sideOf(seat, squad) === "enemy")
        ? "enemy"
        : "yours";

    setArmed(undefined);
    setSelected(squadsOn(layout, side).map(squadKey));
  }

  function turn() {
    // A square squad is the same turned, so there is nothing to change.
    if (!turns) return;

    if (armed) {
      setArmed({ ...armed, turned: !armed.turned });
      return;
    }
    if (!picked || !pickedUnit) return;

    const from = footprintOf(pickedUnit, picked.turned);
    const to = footprintOf(pickedUnit, !picked.turned);
    const turned = { ...picked, turned: !picked.turned };

    // About its middle, or about its corner where the middle does not fit.
    if (
      !change({
        ...turned,
        column: picked.column + Math.floor((from.columns - to.columns) / 2),
        row: picked.row + Math.floor((from.rows - to.rows) / 2),
      })
    ) {
      change(turned);
    }
  }

  function remove() {
    if (group.length === 0) return;

    setSelected([]);
    commit({ squads: squads.filter((squad) => !group.includes(squad)) });
  }

  return {
    armed,
    armedUnit,
    group,
    groupKeys,
    picked,
    pickedUnit,
    pickedSide,
    held,
    turns,
    select: setSelected,
    letGo,
    disarm: () => setArmed(undefined),
    toggleArmed,
    outfit,
    place,
    drop,
    move,
    step,
    selectAll,
    turn,
    remove,
    keepOnly,
    /**
     * Takes the last change back. A squad that stood where it stands now
     * stays picked, so that taking back a tech or a level leaves its controls
     * where they were.
     */
    undo() {
      const earlier = undo();
      if (earlier) keepOnly(earlier.squads);
    },
    clear() {
      setSelected([]);
      clear();
    },
    /** Goes on with the layout on another board or from another seat. */
    carryOver(next: Partial<Layout>) {
      setSelected([]);
      commit(next);
    },
    startFresh() {
      letGo();
      startFresh();
    },
  };
}

export type Hand = ReturnType<typeof useHand>;
