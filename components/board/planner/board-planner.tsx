"use client";

import { useMemo, useRef } from "react";
import {
  AddressKeeper,
  SaveOnReturn,
  StartFresh,
} from "@/components/board/planner/address";
import { BoardLoadout } from "@/components/board/planner/board-loadout";
import {
  BoardPill,
  type PillSubject,
} from "@/components/board/planner/board-pill";
import { BoardRoster } from "@/components/board/planner/board-roster";
import { BoardWalls } from "@/components/board/planner/board-walls";
import { DescriptionPanel } from "@/components/board/planner/description-panel";
import { Help } from "@/components/board/planner/help";
import { StatusLine } from "@/components/board/planner/status-line";
import { StrategyBar } from "@/components/board/planner/strategy-bar";
import { Toolbar, type Tally } from "@/components/board/planner/toolbar";
import { useBoardLayout } from "@/components/board/planner/use-board-layout";
import { useDescriptionChoice } from "@/components/board/planner/use-description-choice";
import { useHand } from "@/components/board/planner/use-hand";
import { useLoadout } from "@/components/board/planner/use-loadout";
import { useSaving } from "@/components/board/planner/use-saving";
import { useShortcuts } from "@/components/board/planner/use-shortcuts";
import { YourPlanPanel } from "@/components/board/planner/your-plan";
import { BoardStage } from "@/components/board/stage/board-stage";
import { SaveDialog, SignInToSave } from "@/components/strategies/save-dialog";
import { Frame } from "@/components/ui/frame";
import type { BoardData } from "@/lib/board/boards";
import { onOtherBoard, onOtherSeat } from "@/lib/board/changes";
import type { CodeTables } from "@/lib/board/code";
import type { Side, Squad } from "@/lib/board/layout";
import { catalogOf } from "@/lib/board/layout-text";
import { squadsOn } from "@/lib/board/placement";
import { squadReach, type Reach } from "@/lib/board/reach";
import { supplyOf } from "@/lib/board/supply";
import { WALL, wallOf } from "@/lib/board/walls";
import { track } from "@/lib/site/analytics";
import { useIsLive } from "@/lib/site/use-is-live";

type BoardPlannerProps = {
  /** What the game has to lay out and to buy. */
  data: BoardData;
  /** The names a layout's code stands for. */
  tables: CodeTables;
  /** The game update a strategy saved from here is saved under. */
  gameUpdate: string;
};

/**
 * A deployment grid to lay squads out on. What is on it is in
 * `useBoardLayout`, what the player holds in `useHand`, what squads and
 * armies are given in `useLoadout`, and saving it all in `useSaving`.
 */
export function BoardPlanner({ data, tables, gameUpdate }: BoardPlannerProps) {
  const catalog = useMemo(() => catalogOf(data), [data]);
  // Your Plan lays its lineups out by unit, in the order the units come in.
  const unitNames = useMemo(
    () => data.units.map(({ name }) => name),
    [data.units],
  );
  const isLive = useIsLive();

  const boardLayout = useBoardLayout(catalog, tables);
  const hand = useHand(boardLayout, catalog.units);
  const loadout = useLoadout(boardLayout, hand, catalog);
  const saving = useSaving(boardLayout, data.specialists);
  const [description, chooseDescription] = useDescriptionChoice();
  const { layout, code } = boardLayout;
  const { armed, armedUnit, picked, groupKeys, held } = hand;

  // The board, and the controls of the squad that is picked, for the keyboard
  // to go from the one to the other.
  const stage = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  useShortcuts({
    hand,
    canUndo: boardLayout.canUndo,
    empty: boardLayout.isEmpty,
    stage,
    tray,
  });

  /** How far a squad reaches with what its side has bought. */
  function reachOf(
    squad: Pick<Squad, "unit" | "level" | "item">,
    side: Side,
  ): Reach | undefined {
    const unit = catalog.units.get(squad.unit);
    const army = layout.armies[side];

    return unit && squadReach(unit, squad, army, data.purchases, data.levels);
  }

  // The pill at the top of the screen names it and carries its controls. They
  // are there from the moment a unit is taken from the list, so nobody has to
  // set a squad down and pick it again to find them.
  let inHand: PillSubject | undefined;
  if (held) {
    const { unit, side, squad } = held;
    inHand = {
      // Everything the pill shows is in the layout or in what is set down.
      key: `${
        armed
          ? `placing ${armed.unit} ${armed.level} ${armed.item}`
          : groupKeys[0]
      } ${boardLayout.current}`,
      name: unit.name,
      thumbnail: unit.thumbnail,
      cost: unit.stats.cost,
      note: armed ? "Placing" : side === "enemy" ? "Enemy" : undefined,
      side,
      reach: reachOf(squad, side) ?? "melee",
      tray: (
        <BoardLoadout
          // A list left open is not carried over to the next squad in hand.
          key={`${side} ${unit.slug} ${armed ? "placing" : groupKeys[0]}`}
          ref={tray}
          unit={unit}
          side={side}
          level={squad.level ?? 1}
          highest={data.levels.length}
          item={squad.item}
          kit={loadout.kitOf(side, unit)}
          onLevel={loadout.setLevel}
          onItem={loadout.toggleItem}
          onTech={loadout.toggleTech}
          onReinforcement={loadout.toggleReinforcement}
        />
      ),
    };
  }

  const wall = data.buildings.find(({ id }) => id === WALL)!;
  const walls = {
    yours: wallOf(layout.at, "yours", layout.built.yours),
    enemy: wallOf(layout.at, "enemy", layout.built.enemy),
  };

  // Counted apart: a squad is the enemy's when it stands on the enemy's ground.
  function counted(side: Side): Tally {
    const its = squadsOn(layout, side);

    return { squads: its.length, supply: supplyOf(its, catalog.units) };
  }
  const tally = { yours: counted("yours"), enemy: counted("enemy") };

  function chooseBoard(id: string) {
    const next = data.boards.find((other) => other.id === id);
    if (!next || next === layout.on) return;

    hand.carryOver(onOtherBoard(layout, next, catalog));
    track("board_changed", { board_id: next.id });
  }

  function chooseSeat(id: string) {
    const next = layout.on.seats.find((other) => other.id === id);
    if (!next || next === layout.at) return;

    hand.carryOver(onOtherSeat(layout, next, catalog));
  }

  function clear() {
    if (boardLayout.isClear) return;

    hand.clear();
    track("board_cleared", {
      board_id: layout.board,
      squad_count: layout.squads.length,
    });
  }

  return (
    // One grid for all of it, so that the description has its place between the
    // bar and the toolbar where it is narrow, and beside the board where it is
    // wide. app/board/page.tsx sets how wide the units and the description are,
    // and its `ROOM` counts on the gaps.
    <div
      className={`grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-[var(--units)_minmax(0,1fr)] lg:items-start ${
        description === "hidden"
          ? "min-[84rem]:grid-cols-[var(--units)_minmax(0,1fr)_2.5rem]"
          : "min-[84rem]:grid-cols-[var(--units)_minmax(0,1fr)_var(--description)]"
      }`}
    >
      {isLive && (
        <>
          <AddressKeeper text={boardLayout.text} code={code} tables={tables} />
          <SaveOnReturn
            known={saving.opened !== undefined}
            onSave={saving.saveOnReturn}
          />
          <StartFresh onFresh={hand.startFresh} />
        </>
      )}

      <StrategyBar
        isLive={isLive}
        boardId={layout.board}
        code={code}
        empty={boardLayout.isEmpty}
        saving={saving}
      />

      <DescriptionPanel
        isLive={isLive}
        opened={saving.opened}
        choice={description}
        onChoose={chooseDescription}
      />

      <Toolbar
        boards={data.boards}
        layout={layout}
        code={code}
        tally={tally}
        canUndo={boardLayout.canUndo}
        isClear={boardLayout.isClear}
        onBoard={chooseBoard}
        onSeat={chooseSeat}
        onUndo={hand.undo}
        onClear={clear}
      />

      {/* The units and, under them, the two walls. Both stay on screen
          beside the board, the list giving up the height. */}
      <div className="relative flex flex-col gap-3 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)]">
        {/* The list scrolls inside the frame, under its title. The frame draws
            its outline on itself, so if it were the one to scroll, the outline
            would scroll away with the list. */}
        <Frame className="lg:flex lg:min-h-0 lg:flex-col">
          <h2 className="px-3 pt-3 pb-2 font-display text-sm text-ice uppercase">
            Units
          </h2>
          <div className="px-3 pt-0.5 pb-4 [scrollbar-color:var(--color-edge)_transparent] [scrollbar-width:thin] lg:min-h-0 lg:overflow-y-auto">
            <BoardRoster
              units={data.units}
              armedSlug={armed?.unit}
              onToggle={hand.toggleArmed}
              onDrop={hand.drop}
            />
          </div>
        </Frame>
        <Frame className="shrink-0 p-3 pb-4">
          <BoardWalls
            building={wall}
            walls={walls}
            onChange={loadout.setWall}
          />
        </Frame>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <StatusLine
          hand={hand}
          reach={picked && hand.pickedSide && reachOf(picked, hand.pickedSide)}
          empty={boardLayout.isEmpty}
        />

        <div className="@container overflow-x-auto">
          <div ref={stage} className="mx-auto w-fit border border-edge">
            <BoardStage
              seat={layout.at}
              metres={data.metres}
              squads={layout.squads}
              unitsBySlug={catalog.units}
              buildings={boardLayout.stood}
              armed={
                armed && armedUnit ? { ...armed, unit: armedUnit } : undefined
              }
              selected={groupKeys}
              reachOf={reachOf}
              onPlace={hand.place}
              onMove={hand.move}
              onSelect={hand.select}
              onEdit={() => tray.current?.querySelector("button")?.focus()}
              walls={walls}
              wall={wall}
              onWall={loadout.setWall}
            />
          </div>
        </div>

        <YourPlanPanel
          yourPlan={layout.yourPlan}
          specialists={data.specialists}
          lineups={data.lineups}
          order={unitNames}
          reinforcements={data.yourPlanReinforcements}
          onChange={(next) => boardLayout.commit({ yourPlan: next })}
          purchases={data.purchases}
          armies={layout.armies}
          onArmy={loadout.setPurchases}
        />

        {/* Fixed to the top of the screen, and after the board in the
            page's order. */}
        <BoardPill subject={inHand} />

        <Help
          openRound={layout.at.flanks[0].openRound}
          metres={data.metres}
          unit={data.units[0]}
        />
      </div>

      <SaveDialog
        mode={saving.mode}
        board={{
          id: layout.board,
          name: layout.on.name,
          squads: layout.squads.length,
          gameUpdate,
        }}
        onClose={saving.close}
        onSaved={saving.saved}
      />
      <SignInToSave
        open={saving.asksToSignIn}
        back={saving.wayBack}
        onClose={saving.close}
      />
    </div>
  );
}
