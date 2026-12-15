"use client";

import { usePathname, useSearchParams } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BoardArmies } from "@/components/board/board-armies";
import { BoardBuildings } from "@/components/board/board-buildings";
import { BoardLoadout } from "@/components/board/board-loadout";
import { BoardPill, type PillSubject } from "@/components/board/board-pill";
import { BoardRoster } from "@/components/board/board-roster";
import { BoardStage } from "@/components/board/board-stage";
import { EditingStrip, type Opened } from "@/components/board/editing-strip";
import { YourPlanPanel } from "@/components/board/your-plan";
import {
  SaveDialog,
  SignInToSave,
  type SaveMode,
} from "@/components/strategies/save-dialog";
import { Frame, frameStyles } from "@/components/ui/frame";
import { CostIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import { useSignedInHint } from "@/lib/accounts/signed-in-hint";
import { withoutOrphans } from "@/lib/board/army-purchases";
import type {
  YourPlanReinforcement,
  YourPlanLineup,
  YourPlanSpecialist,
} from "@/lib/board/boards";
import { boardAddress, packLayout, type CodeTables } from "@/lib/board/code";
import {
  NO_ARMIES,
  EMPTY_YOUR_PLAN,
  type Built,
  type Kit,
  type Layout,
  type Side,
  type Squad,
} from "@/lib/board/layout";
import { readLayout, writeLayout } from "@/lib/board/layout-text";
import {
  areasOf,
  carried,
  firstFree,
  fitted,
  footprintOf,
  mirrored,
  nextFree,
  nextShift,
  rebuilt,
  settle,
  shifted,
  sideOf,
  squadKey,
  standing,
  type Shift,
} from "@/lib/board/placement";
import { ringsOf, squadReach, type Reach } from "@/lib/board/reach";
import {
  saveLayoutText,
  showInAddress,
  useIsLive,
  useLayoutText,
} from "@/lib/board/saved-layout";
import type {
  ArmyPurchase,
  Board,
  BoardUnit,
  Building,
  Seat,
  Square,
} from "@/lib/board/types";
import type { Level } from "@/lib/game/units";
import { track } from "@/lib/site/analytics";
import { supplyOf } from "@/lib/strategies/parts";
import {
  isStrategyId,
  NO_SQUADS,
  type TitleAndDescription,
} from "@/lib/strategies/rules";

/** How many changes can be taken back. */
const UNDO_STEPS = 50;

const SEAT_LABELS: Record<string, string> = { left: "Left", right: "Right" };

const BUTTON = `${frameStyles({ shape: "button", tone: "raised" })} px-4 py-1.5 font-display text-sm uppercase text-ice transition-colors hover:text-white aria-disabled:text-text-dim/50`;

/** The one that publishes, lit among the others. */
const SAVE = `${frameStyles({ shape: "button", tone: "active" })} px-4 py-1.5 font-display text-sm uppercase text-white transition hover:brightness-125 aria-disabled:opacity-50 aria-disabled:hover:brightness-100`;

function choice(current: boolean): string {
  return `${frameStyles({
    shape: "button",
    tone: current ? "active" : "raised",
  })} px-4 py-1.5 font-display text-sm uppercase transition-colors ${
    current ? "text-white" : "text-text-dim hover:text-white"
  }`;
}

/** The list with the id taken out if it is in it, and added if it is not. */
function toggled(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
}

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

/**
 * Keeps a layout's code in the address where nothing else put it there: on a
 * visit that brought the layout from the browser's storage or from a link of
 * before there were codes, and when the header's tab for this page, which
 * leads to the bare address, is picked.
 *
 * It is only rendered in the browser. Reading the address while the page is
 * prerendered would hold the whole board back until a request came.
 */
function AddressKeeper({
  text,
  code,
  tables,
}: {
  text: string;
  code: string;
  tables: CodeTables;
}) {
  const pathname = usePathname();

  useEffect(() => {
    showInAddress(text, code, tables);
  }, [text, code, tables, pathname]);

  return null;
}

/**
 * Opens the save dialog for someone who comes back from signing in. The way
 * back has `?save=1`, which is taken out of the address as it is read, or
 * every later visit to that address would ask for the dialog again.
 *
 * A board opened from a strategy waits for the server to say whose it is:
 * its author, who was signed out and took it for someone else's, is then
 * asked for the changes to it and not for a second strategy.
 *
 * Like the one above, it is only rendered in the browser.
 */
function SaveOnReturn({
  known,
  onSave,
}: {
  /** Whether the server has said whose the strategy in the address is. */
  known: boolean;
  onSave: () => void;
}) {
  const pathname = usePathname();
  const asked = useSearchParams().get("strategy");
  const waits = asked !== null && isStrategyId(asked) && !known;
  const save = useEffectEvent(onSave);

  useEffect(() => {
    if (waits) return;

    const address = new URL(window.location.href);
    if (address.searchParams.get("save") !== "1") return;

    address.searchParams.delete("save");
    window.history.replaceState(
      null,
      "",
      address.pathname + address.search + address.hash,
    );
    save();
  }, [pathname, waits]);

  return null;
}

/**
 * The toolbar's own way to save the board as a strategy. A board opened from
 * a strategy has the strip over it for that, which says what saving makes,
 * so this one stands aside from the first time it is drawn, and comes back
 * if the server says the strategy is gone.
 *
 * Like those above, it is only rendered in the browser.
 */
function ToolbarSave({
  gone,
  empty,
  onSave,
}: {
  /** Whether the server said the strategy in the address is gone. */
  gone: boolean;
  /** Whether the board has no squads, and so nothing to save. */
  empty: boolean;
  onSave: () => void;
}) {
  const asked = useSearchParams().get("strategy");
  if (asked !== null && isStrategyId(asked) && !gone) return null;

  return (
    <button
      type="button"
      aria-disabled={empty}
      title={empty ? NO_SQUADS : undefined}
      onClick={onSave}
      className={SAVE}
    >
      Save Strategy
    </button>
  );
}

/**
 * Wipes the board for someone who comes by New Strategy. The way there has
 * `?new=1`, which is taken out of the address as it is read, or every later
 * visit to that address would wipe the board again.
 *
 * It is done before the browser draws, so the board that was kept is not
 * seen first. Like those above, it is only rendered in the browser.
 */
function StartFresh({ onFresh }: { onFresh: () => void }) {
  const asked = useSearchParams().get("new") === "1";
  const fresh = useEffectEvent(onFresh);

  useLayoutEffect(() => {
    if (!asked) return;

    const address = new URL(window.location.href);
    address.searchParams.delete("new");
    window.history.replaceState(
      null,
      "",
      address.pathname + address.search + address.hash,
    );
    fresh();
  }, [asked]);

  return null;
}

type BoardPlannerProps = {
  boards: Board[];
  units: BoardUnit[];
  /** What can be bought for a whole army. */
  purchases: ArmyPurchase[];
  /** What a match can start a player with beyond the two towers. */
  buildings: Building[];
  /** In ascending order, starting from level 1. */
  levels: Level[];
  /** The specialists Your Plan can name. */
  specialists: YourPlanSpecialist[];
  /** The starting lineups it can name. */
  lineups: YourPlanLineup[];
  /** The reinforcements it can name: powers and support cards. */
  yourPlanReinforcements: YourPlanReinforcement[];
  /** How many metres one side of a grid square is. */
  metres: number;
  /** The names a layout's code stands for. */
  tables: CodeTables;
  /** The game update a strategy saved from here is saved under. */
  gameUpdate: string;
};

/**
 * A deployment grid to lay squads out on. The layout is one piece of text,
 * kept in the page address as a short code, so the page holds nothing of its
 * own to save.
 */
export function BoardPlanner({
  boards,
  units,
  purchases,
  buildings,
  levels,
  specialists,
  lineups,
  yourPlanReinforcements,
  metres,
  tables,
  gameUpdate,
}: BoardPlannerProps) {
  const unitsBySlug = useMemo(
    () => new Map(units.map((unit) => [unit.slug, unit])),
    [units],
  );
  // Your Plan lays its lineups out by unit, in the order the units come in.
  const unitNames = useMemo(() => units.map(({ name }) => name), [units]);
  const catalog = useMemo(
    () => ({
      boards,
      units: unitsBySlug,
      purchases,
      buildings,
      highest: levels.length,
      specialists: specialists.map(({ id }) => id),
      lineups: lineups.map(({ id }) => id),
      yourPlanReinforcements: yourPlanReinforcements.map(({ id }) => id),
    }),
    [
      boards,
      unitsBySlug,
      purchases,
      buildings,
      levels,
      specialists,
      lineups,
      yourPlanReinforcements,
    ],
  );
  const text = useLayoutText(tables);
  const isLive = useIsLive();
  const {
    on: board,
    at: seat,
    squads,
    armies,
    built,
    yourPlan,
  } = useMemo(() => readLayout(text, catalog), [text, catalog]);
  const layout: Layout = {
    board: board.id,
    seat: seat.id,
    squads,
    armies,
    built,
    yourPlan,
  };
  // The buildings that stand, and the squares no squad can take for them.
  const stood = standing(seat, built, buildings);
  const blocked = stood.map(({ area }) => area);
  const current = writeLayout(layout);
  const isBlank =
    current ===
    writeLayout({
      ...layout,
      squads: [],
      armies: NO_ARMIES,
      yourPlan: EMPTY_YOUR_PLAN,
    });
  // The board a first visit opens on. Its address is the page's own, bare.
  const untouched = useMemo(
    () => writeLayout(readLayout("", catalog)),
    [catalog],
  );

  /** The code a layout has in the address. */
  function codeOf(layoutText: string, written: Layout): string {
    return layoutText === untouched ? "" : packLayout(written, tables);
  }
  const code = codeOf(current, layout);

  // Earlier layouts, the unit being set down and the squads that are picked.
  // All three are text: the objects are looked up again on every render. The
  // unit being set down has the level and the item of the next squad of it.
  const [past, setPast] = useState<string[]>([]);
  const [armed, setArmed] = useState<{
    unit: string;
    turned: boolean;
    level?: number;
    item?: string;
  }>();
  const [selected, setSelected] = useState<string[]>([]);
  const [copy, setCopy] = useState<"Copy Link" | "Link Copied" | "Copy Failed">(
    "Copy Link",
  );
  // Whether the board is being saved, as a new strategy or as the changes to
  // the one it was opened from. The strip over the board learns of that one
  // from the server: nothing while it asks, and null once it is known gone.
  const [saving, setSaving] = useState<"new" | "changes">();
  const [opened, setOpened] = useState<Opened | null>();
  // The title and description typed into Save Changes that are not saved yet.
  // They outlive the window, and name their strategy so they never show on
  // another.
  const [typed, setTyped] = useState<TitleAndDescription & { id: string }>();
  const signedIn = useSignedInHint();

  // The board, and the controls of the squad that is picked, for the keyboard
  // to go from the one to the other.
  const stage = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);

  const armedUnit = armed && unitsBySlug.get(armed.unit);
  // The squads that are picked. One alone has its controls and its range;
  // several move together and come off together.
  const group = squads.filter((squad) => selected.includes(squadKey(squad)));
  const groupKeys = group.map(squadKey);
  const picked = group.length === 1 ? group[0] : undefined;
  const pickedUnit = picked && unitsBySlug.get(picked.unit);
  const pickedSide = picked && sideOf(seat, picked);

  /** How far a squad reaches with what its side has bought. */
  function reachOf(
    squad: Pick<Squad, "unit" | "level" | "item">,
    side: Side,
  ): Reach | undefined {
    const unit = unitsBySlug.get(squad.unit);
    return unit && squadReach(unit, squad, armies[side], purchases, levels);
  }

  const pickedReach = picked && pickedSide && reachOf(picked, pickedSide);
  // The unit the Turn button and the R key act on, and whether turning it
  // changes anything: a square squad is the same either way.
  const subject = armedUnit ?? pickedUnit;
  const turns =
    subject !== undefined &&
    subject.formation.footprint.columns !== subject.formation.footprint.rows;
  // What is in hand: the unit being set down, or else the squad that is picked,
  // with the army its tech and its reinforcements are bought for. A unit being
  // set down is the player's own until a squad of it lands on the enemy's
  // ground.
  const held = armedUnit ? armed : picked;
  const hand: { unit: BoardUnit; side: Side } | undefined = armedUnit
    ? { unit: armedUnit, side: "yours" }
    : pickedUnit && pickedSide
      ? { unit: pickedUnit, side: pickedSide }
      : undefined;

  // The pill at the top of the screen names it and carries its controls. They
  // are there from the moment a unit is taken from the list, so nobody has to
  // set a squad down and pick it again to find them.
  let inHand: PillSubject | undefined;
  if (hand && held) {
    const { name, thumbnail, stats } = hand.unit;
    inHand = {
      // Everything the pill shows is in the layout or in what is set down.
      key: `${
        armed
          ? `placing ${armed.unit} ${armed.level} ${armed.item}`
          : groupKeys[0]
      } ${current}`,
      name,
      thumbnail,
      cost: stats.cost,
      note: armed ? "Placing" : hand.side === "enemy" ? "Enemy" : undefined,
      side: hand.side,
      reach: reachOf(held, hand.side) ?? "melee",
      tray: (
        <BoardLoadout
          // A list left open is not carried over to the next squad in hand.
          key={`${hand.side} ${hand.unit.slug} ${armed ? "placing" : groupKeys[0]}`}
          ref={tray}
          unit={hand.unit}
          side={hand.side}
          level={held.level ?? 1}
          highest={levels.length}
          item={held.item}
          kit={kitOf(hand.side, hand.unit)}
          onLevel={setLevel}
          onItem={toggleItem}
          onTech={toggleTech}
          onReinforcement={toggleReinforcement}
        />
      ),
    };
  }

  // Counted apart: a squad is the enemy's when it stands on the enemy's ground.
  const counted = (side: Side) => {
    const its = squads.filter((squad) => sideOf(seat, squad) === side);

    return { squads: its.length, supply: supplyOf(its, unitsBySlug) };
  };
  const tally = { yours: counted("yours"), enemy: counted("enemy") };

  function commit(change: Partial<Layout>) {
    const next = { ...layout, ...change };
    const nextText = writeLayout(next);
    if (nextText === current) return;

    setPast([...past, current].slice(-UNDO_STEPS));
    saveLayoutText(nextText, codeOf(nextText, next));
  }

  /** The tech and the reinforcements every squad of a unit has on one side. */
  function kitOf(side: Side, unit: BoardUnit): Kit {
    return armies[side].kits[unit.slug] ?? { techs: [], reinforcements: [] };
  }

  function setLevel(level: number) {
    // A unit being set down has no squad to change yet: this is the level
    // the next squad of it is set down at.
    if (armed) {
      setArmed({ ...armed, level });
      return;
    }
    if (!picked || !pickedSide) return;

    commit({
      squads: squads.map((squad) =>
        squad === picked ? { ...picked, level } : squad,
      ),
    });
    track("board_loadout_updated", {
      board_id: board.id,
      side: pickedSide,
      category: "level",
      unit_slug: picked.unit,
      level,
    });
  }

  /** A squad carries one item, so another takes its place. */
  function toggleItem(id: string) {
    if (armed) {
      setArmed({ ...armed, item: armed.item === id ? undefined : id });
      return;
    }
    if (!picked || !pickedSide) return;

    const on = picked.item !== id;
    commit({
      squads: squads.map((squad) =>
        squad === picked ? { ...picked, item: on ? id : undefined } : squad,
      ),
    });
    track("board_loadout_updated", {
      board_id: board.id,
      side: pickedSide,
      category: "item",
      unit_slug: picked.unit,
      option: id,
      on,
    });
  }

  /** Changes the kit of the unit in hand, for every squad of it on its side. */
  function setKit(change: Partial<Kit>) {
    if (!hand) return;

    const army = armies[hand.side];
    const kit = { ...kitOf(hand.side, hand.unit), ...change };
    commit({
      armies: {
        ...armies,
        [hand.side]: { ...army, kits: { ...army.kits, [hand.unit.slug]: kit } },
      },
    });
  }

  function toggleTech(id: string) {
    if (!hand) return;

    const { techs } = kitOf(hand.side, hand.unit);
    const on = !techs.includes(id);
    if (on && techs.length >= hand.unit.techSlots) return;

    setKit({ techs: toggled(techs, id) });
    track("board_loadout_updated", {
      board_id: board.id,
      side: hand.side,
      category: "tech",
      unit_slug: hand.unit.slug,
      option: id,
      on,
    });
  }

  function toggleReinforcement(id: string) {
    if (!hand) return;

    const { reinforcements } = kitOf(hand.side, hand.unit);
    setKit({ reinforcements: toggled(reinforcements, id) });
    track("board_loadout_updated", {
      board_id: board.id,
      side: hand.side,
      category: "reinforcement",
      unit_slug: hand.unit.slug,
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
      board_id: board.id,
      side,
      category: "army_upgrade",
      option: purchase.id,
      times,
    });
  }

  /** The squares the buildings take on a seat. */
  function blockedOn(on: Seat, by: Record<Side, Built>) {
    return standing(on, by, buildings).map(({ area }) => area);
  }

  /** A squad cannot stand on a building, so one in the way goes off the board. */
  function setBuilt(side: Side, change: Partial<Built>) {
    const next = { ...built, [side]: { ...built[side], ...change } };
    const kept = fitted(seat, squads, unitsBySlug, blockedOn(seat, next));

    const stays = kept.map(squadKey);
    setSelected(groupKeys.filter((key) => stays.includes(key)));
    commit({ built: next, squads: kept });
  }

  /** A spot holds one building, so a cannon takes the place of the other. */
  function toggleBuilding(side: Side, building: Building) {
    const { ids } = built[side];
    const on = !ids.includes(building.id);
    const next = ids.filter(
      (id) =>
        buildings.find((other) => other.id === id)?.site !== building.site,
    );
    if (on) next.push(building.id);

    // In the order the game lists them, however they were put up.
    setBuilt(side, {
      ids: buildings.flatMap(({ id }) => (next.includes(id) ? id : [])),
    });
    track("board_loadout_updated", {
      board_id: board.id,
      side,
      category: "building",
      option: building.id,
      on,
    });
  }

  function reverseBuildings(side: Side) {
    const reversed = !built[side].reversed;

    setBuilt(side, { reversed });
    track("board_loadout_updated", {
      board_id: board.id,
      side,
      category: "building",
      option: "reversed",
      on: reversed,
    });
  }

  function undo() {
    const previous = past.at(-1);
    if (previous === undefined) return;

    setPast(past.slice(0, -1));
    // A squad that stood where it stands now stays picked, so that taking
    // back a tech or a level leaves its controls where they were.
    const earlier = readLayout(previous, catalog);
    const before = earlier.squads.map(squadKey);
    setSelected(groupKeys.filter((key) => before.includes(key)));
    saveLayoutText(previous, codeOf(previous, earlier));
  }

  function chooseBoard(id: string) {
    const next = boards.find((other) => other.id === id);
    if (!next || next === board) return;

    const nextSeat =
      next.seats.find((other) => other.id === seat.id) ?? next.seats[0];
    const nextBuilt = rebuilt(built, nextSeat);
    setSelected([]);
    commit({
      board: next.id,
      seat: nextSeat.id,
      built: nextBuilt,
      squads: fitted(
        nextSeat,
        carried(squads, seat, nextSeat),
        unitsBySlug,
        blockedOn(nextSeat, nextBuilt),
      ),
    });
    track("board_changed", { board_id: next.id });
  }

  /**
   * The other side of the same board is its mirror image, so the squads are
   * mirrored too, and so are the buildings.
   */
  function chooseSeat(id: string) {
    const next = board.seats.find((other) => other.id === id);
    if (!next || next === seat) return;

    const nextBuilt = rebuilt(built, next, { mirrored: true });
    setSelected([]);
    commit({
      seat: next.id,
      built: nextBuilt,
      squads: fitted(
        next,
        mirrored(squads, seat, unitsBySlug),
        unitsBySlug,
        blockedOn(next, nextBuilt),
      ),
    });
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

  /** For the keyboard: the squad goes to the first free place and is picked, ready to be moved. */
  function drop(slug: string) {
    const unit = unitsBySlug.get(slug);
    const square =
      unit &&
      firstFree(
        seat,
        [...areasOf(squads, unitsBySlug), ...blocked],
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
    if (!settle(seat, others, unitsBySlug, next, blocked)) return false;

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
    const moved = shifted(seat, squads, keys, unitsBySlug, by, blocked);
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
    setSelected(
      squads.flatMap((squad) =>
        sideOf(seat, squad) === side ? squadKey(squad) : [],
      ),
    );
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

  /** A layout's link is the board's address with the layout's code. */
  function copyLink() {
    navigator.clipboard
      .writeText(window.location.origin + boardAddress(code))
      .then(
        () => {
          setCopy("Link Copied");
          track("board_layout_shared", {
            board_id: board.id,
            squad_count: squads.length,
          });
        },
        // A browser can refuse. The address bar still holds the link.
        () => setCopy("Copy Failed"),
      )
      .then(() => window.setTimeout(() => setCopy("Copy Link"), 2000));
  }

  /**
   * Leaves the board as a first visit finds it, for a new strategy to start
   * on. Undo brings back the board that was there.
   */
  function startFresh() {
    setArmed(undefined);
    setSelected([]);
    if (current === untouched) return;

    setPast([...past, current].slice(-UNDO_STEPS));
    saveLayoutText(untouched, "");
  }

  // The author's own strategy, as it is saved, and its title and description
  // as they stand: the ones typed for it, or else the saved ones.
  const mine = opened?.saved
    ? {
        id: opened.id,
        title: opened.title,
        description: opened.saved.description ?? "",
        code: opened.saved.code,
        gameUpdate: opened.saved.gameUpdate,
      }
    : undefined;
  const titleAndDescription = mine && typed?.id === mine.id ? typed : mine;
  const titleOrDescriptionChanged =
    mine !== undefined &&
    titleAndDescription !== undefined &&
    (titleAndDescription.title !== mine.title ||
      titleAndDescription.description !== mine.description);

  /** Opens the save dialog, or the ask to sign in that comes before it. */
  function saveStrategy() {
    if (squads.length === 0) return;

    setSaving("new");
    track("strategy_save_opened", { board_id: board.id, signed_in: signedIn });
  }

  /**
   * Opens the window that saves the board, the title and the description to the
   * strategy.
   */
  function saveChanges() {
    if (squads.length === 0 || !mine) return;

    setSaving("changes");
  }

  /** What the strip says of the strategy in the address, as it learns it. */
  function strategyOpened(next: Opened | null | undefined) {
    setOpened(next);
    // Leaving a strategy drops what was typed for it, as it drops what was
    // changed on its board.
    if (next === undefined) {
      setTyped(undefined);
      setSaving(undefined);
    }
  }

  // Saving makes a new strategy, which starts with the title and description
  // of the author's own. One saved from someone else's says so, and starts with
  // none: those are theirs. The changes to a strategy go back to it.
  const saveMode: SaveMode | undefined =
    saving === undefined
      ? undefined
      : saving === "changes"
        ? mine &&
          titleAndDescription && {
            kind: "changes",
            id: mine.id,
            title: titleAndDescription.title,
            description: titleAndDescription.description,
            changed: {
              board: code !== mine.code,
              titleAndDescription: titleOrDescriptionChanged,
            },
            onType: (next) => setTyped({ id: mine.id, ...next }),
          }
        : opened && !opened.isAuthor
          ? { kind: "copy", basedOnId: opened.id }
          : {
              kind: "new",
              title: titleAndDescription?.title,
              description: titleAndDescription?.description,
            };
  // Where signing in leads back to: this board, asking to be saved.
  const wayBack = `${boardAddress(code)}?save=1${opened ? `&strategy=${opened.id}` : ""}`;

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    // A dialog over the page takes every key.
    if (document.querySelector("dialog:modal")) return;

    const key = event.key.toLowerCase();

    if (event.metaKey || event.ctrlKey) {
      if (key === "z" && past.length > 0) {
        event.preventDefault();
        undo();
      } else if (key === "a" && squads.length > 0) {
        // In a field to type in, it still selects what was typed.
        if (
          document.activeElement?.closest("input, textarea, [contenteditable]")
        ) {
          return;
        }
        event.preventDefault();
        selectAll();
      }
      return;
    }
    if (event.altKey) return;

    const steps: Record<string, [number, number]> = {
      arrowleft: [-1, 0],
      arrowright: [1, 0],
      arrowup: [0, -1],
      arrowdown: [0, 1],
    };

    if (key === "escape") {
      // From a squad's controls, Escape goes back to the squad. From those
      // of a unit being set down, it stops setting it down.
      if (!armed && tray.current?.contains(document.activeElement)) {
        stage.current
          ?.querySelector<HTMLElement>('[aria-pressed="true"]')
          ?.focus();
        return;
      }
      setArmed(undefined);
      setSelected([]);
    } else if (key === "r" || key === "t") {
      turn();
    } else if (group.length > 0 && (key === "delete" || key === "backspace")) {
      event.preventDefault();
      remove();
    } else if (group.length > 1 && steps[key]) {
      event.preventDefault();

      // The group goes as far as it takes for every squad of it to be clear.
      const by = nextShift(
        seat,
        squads,
        groupKeys,
        unitsBySlug,
        steps[key],
        blocked,
      );
      if (by) move(groupKeys, by);
    } else if (picked && pickedUnit && steps[key]) {
      event.preventDefault();

      // One square, or as many as it takes to get past what is in the way.
      // That is how the keys reach a flank or the enemy's field.
      const others = squads.filter((squad) => squad !== picked);
      const to = nextFree(
        seat,
        [...areasOf(others, unitsBySlug), ...blocked],
        { ...picked, ...footprintOf(pickedUnit, picked.turned) },
        steps[key],
      );
      if (to) change({ ...picked, ...to });
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="mt-6 flex flex-col gap-5">
      {isLive && <AddressKeeper text={text} code={code} tables={tables} />}
      {isLive && (
        <SaveOnReturn
          known={opened !== undefined}
          onSave={mine ? saveChanges : saveStrategy}
        />
      )}
      {isLive && <StartFresh onFresh={startFresh} />}
      {isLive && (
        <EditingStrip
          boardId={board.id}
          empty={squads.length === 0}
          titleOrDescriptionChanged={titleOrDescriptionChanged}
          opened={opened}
          onOpened={strategyOpened}
          onSave={saveStrategy}
          onSaveChanges={saveChanges}
        />
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Board" className="flex flex-wrap gap-1.5">
          {boards.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === board.id}
              onClick={() => chooseBoard(id)}
              className={choice(id === board.id)}
            >
              {name}
            </button>
          ))}
        </div>

        {board.seats.length > 1 && (
          <div
            role="group"
            aria-label="Your side"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="mr-1 text-text-dim">Your side</span>
            {board.seats.map(({ id }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === seat.id}
                onClick={() => chooseSeat(id)}
                className={choice(id === seat.id)}
              >
                {SEAT_LABELS[id] ?? id}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:ml-auto">
          {/* Both are always shown, so the first enemy squad does not push the page about. */}
          <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xl tabular-nums">
            <div className="flex items-center gap-2.5 text-white">
              <dt className="sr-only">Your squads</dt>
              <dd>
                <RunningNumber value={tally.yours.squads} />{" "}
                {tally.yours.squads === 1 ? "squad" : "squads"}
              </dd>
              <dd className="flex items-center gap-1.5 font-semibold text-credit">
                <CostIcon className="size-5" />
                <RunningNumber value={tally.yours.supply} />
              </dd>
            </div>
            <div className="flex items-center gap-2.5 text-red-300">
              <dt>Enemy</dt>
              <dd>
                <RunningNumber value={tally.enemy.squads} />
              </dd>
              <dd className="flex items-center gap-1.5 font-semibold">
                <CostIcon className="size-5" />
                <RunningNumber value={tally.enemy.supply} />
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-disabled={past.length === 0}
              onClick={undo}
              className={BUTTON}
            >
              Undo
            </button>
            <button
              type="button"
              aria-disabled={isBlank}
              onClick={() => {
                if (isBlank) return;

                // What the two armies have bought goes with the squads, and
                // so does Your Plan. The buildings are the board's, and stay.
                setSelected([]);
                commit({
                  squads: [],
                  armies: NO_ARMIES,
                  yourPlan: EMPTY_YOUR_PLAN,
                });
                track("board_cleared", {
                  board_id: board.id,
                  squad_count: squads.length,
                });
              }}
              className={BUTTON}
            >
              Clear Board
            </button>
            <button type="button" onClick={copyLink} className={BUTTON}>
              <span aria-live="polite">{copy}</span>
            </button>
            {isLive ? (
              <ToolbarSave
                gone={opened === null}
                empty={squads.length === 0}
                onSave={saveStrategy}
              />
            ) : (
              // The address is not known yet, and it says whether this one
              // shows. Its place is kept, so nothing moves when it does.
              <span aria-hidden className={`${SAVE} invisible`}>
                Save Strategy
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
        {/* The units and, under them, what the two armies have bought and
            the buildings they have. Both stay on screen beside the board,
            the list giving up the height. A list of upgrades opens from here
            over the board, so while one is open this is drawn over the board
            and what stands on it, though still under the pill. */}
        <div className="relative flex flex-col gap-3 has-[[role=dialog]]:z-45 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)]">
          {/* The list scrolls inside the frame. The frame draws its outline on
              itself, so if it were the one to scroll, the outline would scroll
              away with the list. */}
          <Frame className="lg:flex lg:min-h-0 lg:flex-col">
            <div className="p-3 pb-4 [scrollbar-color:var(--color-edge)_transparent] [scrollbar-width:thin] lg:min-h-0 lg:overflow-y-auto">
              <BoardRoster
                units={units}
                armed={armed?.unit}
                onToggle={toggleArmed}
                onDrop={drop}
              />
            </div>
          </Frame>
          <Frame className="flex shrink-0 flex-col gap-3 p-3 pb-4">
            <BoardArmies
              purchases={purchases}
              armies={armies}
              onChange={setPurchase}
            />
            <div className="border-t border-edge/50 pt-2.5">
              <BoardBuildings
                buildings={buildings}
                built={built}
                reversible={seat.sites.length > 1}
                onToggle={toggleBuilding}
                onReverse={reverseBuildings}
              />
            </div>
          </Frame>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {/* This block is as tall whatever it says. If it grew as a squad was
              picked, the board would move under the finger that picked it. */}
          <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:gap-4">
            <p className="min-h-[2lh] sm:min-h-0">
              {armedUnit ? (
                <>
                  Placing <span className="text-white">{armedUnit.name}</span>.
                  Pick a square to set a squad down.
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
                    <ReachWords reach={pickedReach} />
                  </span>
                </>
              ) : (
                <span className="text-text-dim">
                  {squads.length === 0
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
                <button
                  type="button"
                  onClick={() => setArmed(undefined)}
                  className={BUTTON}
                >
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

          <div className="@container overflow-x-auto">
            <div ref={stage} className="w-fit border border-edge">
              <BoardStage
                seat={seat}
                metres={metres}
                squads={squads}
                unitsBySlug={unitsBySlug}
                buildings={stood}
                armed={
                  armed && armedUnit ? { ...armed, unit: armedUnit } : undefined
                }
                selected={groupKeys}
                reachOf={reachOf}
                onPlace={place}
                onMove={move}
                onSelect={setSelected}
                onEdit={() => tray.current?.querySelector("button")?.focus()}
              />
            </div>
          </div>

          <YourPlanPanel
            yourPlan={yourPlan}
            specialists={specialists}
            lineups={lineups}
            order={unitNames}
            reinforcements={yourPlanReinforcements}
            onChange={(next) => commit({ yourPlan: next })}
          />

          {/* Fixed to the top of the screen, and after the board in the
              page's order. */}
          <BoardPill subject={inHand} />

          <ul className="flex flex-col gap-1 text-base text-text-dim">
            <li>
              One square is {metres} m, the same metres a range is given in. The
              ring is a unit&apos;s range, drawn from the middle of its squad. A
              unit that reaches further in the air than on the ground, or the
              other way, has a ring for each, and the dashed one is for
              aircraft.
            </li>
            <li>
              The pointer names the squad it rests on. Pick a squad to set its
              level and its item, and the tech and the cards of its unit, which
              every squad of that unit on its side then has. A plus opens all
              there is to add, and what changes how far a unit reaches has a
              mark on it. What a whole army has bought is under the unit list,
              for you and for the enemy. A unit you are placing has the same
              controls: a level and an item set there go to the next squad you
              set down and to that one only, and the tech and the cards are your
              army&apos;s. From the keyboard, Enter on a squad goes to its
              controls and Escape comes back.
            </li>
            <li>
              The board starts both players with a Defensive Wall and a
              Rapid-Fire Cannon. A match can deal the Anti-Armor Cannon in its
              place, or the wall alone: under the unit list, set the ones your
              match has, for you and for the enemy, and take one down once it is
              sold.
              {seat.sites.length > 1 &&
                " The game deals them one way round or the other, and the arrows swap them over."}{" "}
              No squad can stand on a building, so a squad in the way of one
              comes off the board.
            </li>
            <li>
              Drag over empty ground to pick every squad the box touches, or
              hold Shift, Ctrl or ⌘ and click squads to add them or let them go.
              Ctrl A or ⌘ A picks all your squads, or all the enemy&apos;s when
              an enemy squad is picked. Squads picked together move together, by
              dragging one of them or with the arrow keys, and Delete takes them
              all off. As in the game, if one of them cannot stand where they
              are going, none of them moves.
            </li>
            <li>
              A squad you are placing shows green on your ground and red on the
              enemy&apos;s, where it becomes an enemy squad and is counted
              apart. Yellow stripes mean it cannot stand there.
            </li>
            <li>
              Your {seat.flanks.length === 1 ? "flank is" : "flanks are"} beside
              the enemy&apos;s field, and the enemy&apos;s{" "}
              {seat.enemyFlanks.length === 1 ? "is" : "are"} beside yours.
              Nobody can deploy to a flank before round{" "}
              {seat.flanks[0].openRound}.
            </li>
            {seat.ally && (
              <li>
                Your teammate&apos;s field is on your {seat.ally.side}, past the
                bright edge.{" "}
                {seat.ally.gap === 0
                  ? "It starts where yours ends."
                  : `It starts ${seat.ally.gap} squares from yours.`}
              </li>
            )}
          </ul>
        </div>
      </div>

      <SaveDialog
        code={code}
        yourPlan={yourPlan}
        mode={signedIn ? saveMode : undefined}
        board={{
          id: board.id,
          name: board.name,
          squads: squads.length,
          enemySquads: tally.enemy.squads,
          // A strategy stays in the update it was first saved in.
          gameUpdate:
            saving === "changes" && mine ? mine.gameUpdate : gameUpdate,
        }}
        specialists={specialists}
        onClose={() => setSaving(undefined)}
      />
      <SignInToSave
        open={saving !== undefined && !signedIn}
        back={wayBack}
        onClose={() => setSaving(undefined)}
      />
    </div>
  );
}
