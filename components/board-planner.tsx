"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { BoardPill, type PillSubject } from "@/components/board-pill";
import { BoardRoster } from "@/components/board-roster";
import { BoardStage } from "@/components/board-stage";
import { Frame, frameStyles } from "@/components/frame";
import { CostIcon } from "@/components/icons";
import { RunningNumber } from "@/components/running-number";
import { track } from "@/lib/analytics";
import type { Board, BoardUnit, Square } from "@/lib/boards";
import {
  areasOf,
  carried,
  firstFree,
  fitted,
  footprintOf,
  mirrored,
  nextFree,
  readLayout,
  settle,
  sideOf,
  squadKey,
  writeLayout,
  type Squad,
} from "@/lib/placement";
import { saveLayoutText, useLayoutText } from "@/lib/saved-layout";

/** How many changes can be taken back. */
const UNDO_STEPS = 50;

const SEAT_LABELS: Record<string, string> = { left: "Left", right: "Right" };

const BUTTON = `${frameStyles({ shape: "button", tone: "raised" })} px-4 py-1.5 font-display text-sm uppercase text-ice transition-colors hover:text-white aria-disabled:text-text-dim/50`;

function choice(current: boolean): string {
  return `${frameStyles({
    shape: "button",
    tone: current ? "active" : "raised",
  })} px-4 py-1.5 font-display text-sm uppercase transition-colors ${
    current ? "text-white" : "text-text-dim hover:text-white"
  }`;
}

type BoardPlannerProps = {
  boards: Board[];
  units: BoardUnit[];
  /** How many metres one side of a grid square is. */
  metres: number;
};

/**
 * A deployment grid to lay squads out on. The layout is one piece of text,
 * kept in the page address, so the page holds nothing of its own to save.
 */
export function BoardPlanner({ boards, units, metres }: BoardPlannerProps) {
  const unitsBySlug = useMemo(
    () => new Map(units.map((unit) => [unit.slug, unit])),
    [units],
  );
  const text = useLayoutText();
  const { on: board, at: seat, squads } = useMemo(
    () => readLayout(text, boards, unitsBySlug),
    [text, boards, unitsBySlug],
  );
  const current = writeLayout({ board: board.id, seat: seat.id, squads });

  // Earlier layouts, the unit being set down and the squad that is picked.
  // All three are text: the objects are looked up again on every render.
  const [past, setPast] = useState<string[]>([]);
  const [armed, setArmed] = useState<{ unit: string; turned: boolean }>();
  const [selected, setSelected] = useState<string>();
  const [copy, setCopy] = useState<"Copy Link" | "Link Copied" | "Copy Failed">(
    "Copy Link",
  );

  const armedUnit = armed && unitsBySlug.get(armed.unit);
  const picked = squads.find((squad) => squadKey(squad) === selected);
  const pickedUnit = picked && unitsBySlug.get(picked.unit);
  // The unit the Turn button and the R key act on, and whether turning it
  // changes anything: a square squad is the same either way.
  const subject = armedUnit ?? pickedUnit;
  const turns =
    subject !== undefined &&
    subject.formation.footprint.columns !== subject.formation.footprint.rows;
  // What the pill at the top of the screen names: the unit being set down,
  // or else the squad that is picked.
  let inHand: PillSubject | undefined;
  if (armedUnit) {
    const { name, thumbnail, cost } = armedUnit;
    inHand = { name, thumbnail, cost, note: "Placing", side: "yours" };
  } else if (picked && pickedUnit) {
    const { name, thumbnail, cost } = pickedUnit;
    const side = sideOf(seat, picked);
    inHand = {
      name,
      thumbnail,
      cost,
      note: side === "enemy" ? "Enemy" : undefined,
      side,
    };
  }

  // Counted apart: a squad is the enemy's when it stands on the enemy's ground.
  const tally = {
    yours: { squads: 0, supply: 0 },
    enemy: { squads: 0, supply: 0 },
  };
  for (const squad of squads) {
    const side = tally[sideOf(seat, squad)];
    side.squads += 1;
    side.supply += unitsBySlug.get(squad.unit)?.cost ?? 0;
  }

  function commit(next: Squad[], to = { board: board.id, seat: seat.id }) {
    const nextText = writeLayout({ ...to, squads: next });
    if (nextText === current) return;

    setPast([...past, current].slice(-UNDO_STEPS));
    saveLayoutText(nextText);
  }

  function undo() {
    const previous = past.at(-1);
    if (previous === undefined) return;

    setPast(past.slice(0, -1));
    setSelected(undefined);
    saveLayoutText(previous);
  }

  function chooseBoard(id: string) {
    const next = boards.find((other) => other.id === id);
    if (!next || next === board) return;

    const nextSeat = next.seats.find((other) => other.id === seat.id) ?? next.seats[0];
    setSelected(undefined);
    commit(fitted(nextSeat, carried(squads, seat, nextSeat), unitsBySlug), {
      board: next.id,
      seat: nextSeat.id,
    });
    track("board_changed", { board_id: next.id });
  }

  /** The other side of the same board is its mirror image, so the squads are mirrored too. */
  function chooseSeat(id: string) {
    const next = board.seats.find((other) => other.id === id);
    if (!next || next === seat) return;

    setSelected(undefined);
    commit(fitted(next, mirrored(squads, seat, unitsBySlug), unitsBySlug), {
      board: board.id,
      seat: next.id,
    });
  }

  function toggleArmed(slug: string) {
    setArmed(armed?.unit === slug ? undefined : { unit: slug, turned: false });
    setSelected(undefined);
  }

  function place(square: Square) {
    if (!armed) return;

    const squad = { ...armed, column: square.column, row: square.row };
    commit([...squads, squad]);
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
      firstFree(seat, areasOf(squads, unitsBySlug), footprintOf(unit, false));
    if (!square) return;

    setArmed(undefined);
    setSelected(squadKey(square));
    commit([...squads, { unit: slug, ...square, turned: false }]);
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
    if (!settle(seat, others, unitsBySlug, next)) return false;

    setSelected(squadKey(next));
    commit(squads.map((squad) => (squad === picked ? next : squad)));
    return true;
  }

  function move(key: string, square: Square) {
    const squad = squads.find((other) => squadKey(other) === key);
    if (!squad) return;

    setSelected(squadKey(square));
    commit(
      squads.map((other) =>
        other === squad
          ? { ...squad, column: square.column, row: square.row }
          : other,
      ),
    );
    track("board_squad_moved", {
      board_id: board.id,
      unit_slug: squad.unit,
      side: sideOf(seat, square),
    });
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
    if (!picked) return;

    setSelected(undefined);
    commit(squads.filter((squad) => squad !== picked));
  }

  /** The address is the layout, so the link is the address. */
  function copyLink() {
    navigator.clipboard
      .writeText(window.location.href)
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

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const key = event.key.toLowerCase();

    if (event.metaKey || event.ctrlKey) {
      if (key === "z" && past.length > 0) {
        event.preventDefault();
        undo();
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
      setArmed(undefined);
      setSelected(undefined);
    } else if (key === "r" || key === "t") {
      turn();
    } else if (picked && (key === "delete" || key === "backspace")) {
      event.preventDefault();
      remove();
    } else if (picked && pickedUnit && steps[key]) {
      event.preventDefault();

      // One square, or as many as it takes to get past what is in the way.
      // That is how the keys reach a flank or the enemy's field.
      const others = squads.filter((squad) => squad !== picked);
      const to = nextFree(
        seat,
        areasOf(others, unitsBySlug),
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
      <BoardPill subject={inHand} />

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
              aria-disabled={squads.length === 0}
              onClick={() => {
                if (squads.length === 0) return;

                setSelected(undefined);
                commit([]);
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
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
        {/* The list scrolls inside the frame. The frame draws its outline on
            itself, so if it were the one to scroll, the outline would scroll
            away with the list. */}
        <Frame className="lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100dvh-2rem)] lg:flex-col">
          <div className="p-3 pb-4 [scrollbar-color:var(--color-edge)_transparent] [scrollbar-width:thin] lg:min-h-0 lg:overflow-y-auto">
            <BoardRoster
              units={units}
              armed={armed?.unit}
              onToggle={toggleArmed}
              onDrop={drop}
            />
          </div>
        </Frame>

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
              ) : picked && pickedUnit ? (
                <>
                  <span className="text-white">
                    {sideOf(seat, picked) === "enemy" && "Enemy "}
                    {pickedUnit.name}
                  </span>
                  <span className="text-text-dim">
                    {" "}
                    takes {footprintOf(pickedUnit, picked.turned).columns}×
                    {footprintOf(pickedUnit, picked.turned).rows} squares
                    {pickedUnit.range === "melee"
                      ? " and fights in melee."
                      : ` and reaches ${pickedUnit.range} m, the ring around it.`}
                  </span>
                </>
              ) : (
                <span className="text-text-dim">
                  {squads.length === 0
                    ? "Pick a unit, then a square to set its squad down."
                    : "Drag a squad to move it. Select one to turn it or take it off."}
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
                  aria-disabled={!picked}
                  onClick={remove}
                  className={BUTTON}
                >
                  Remove <kbd className="font-sans text-text-dim">Del</kbd>
                </button>
              )}
            </div>
          </div>

          <div className="@container overflow-x-auto">
            <div className="w-fit border border-edge">
              <BoardStage
                seat={seat}
                metres={metres}
                squads={squads}
                unitsBySlug={unitsBySlug}
                armed={armed && armedUnit ? { unit: armedUnit, turned: armed.turned } : undefined}
                selected={selected}
                onPlace={place}
                onMove={move}
                onSelect={setSelected}
              />
            </div>
          </div>

          <ul className="flex flex-col gap-1 text-base text-text-dim">
            <li>
              One square is {metres} m, the same metres a range is given in.
              The ring is a unit&apos;s range, drawn from the middle of its
              squad.
            </li>
            <li>
              A squad you are placing shows green on your ground and red on
              the enemy&apos;s, where it becomes an enemy squad and is counted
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
                Your teammate&apos;s field is on your {seat.ally.side}, past
                the bright edge.{" "}
                {seat.ally.gap === 0
                  ? "It starts where yours ends."
                  : `It starts ${seat.ally.gap} squares from yours.`}
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
