"use client";

import Image from "next/image";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { ChevronDownIcon } from "@/components/icons";
import type { Area, BoardUnit, Seat, Square } from "@/lib/boards";
import {
  contains,
  footprintOf,
  isFree,
  sideOf,
  squadKey,
  type Side,
  type Squad,
} from "@/lib/placement";

/** The two core buildings, by the names the game gives them. */
const TOWERS = {
  "command-center": { name: "Command Center", image: "/site/command-center.png" },
  "research-center": { name: "Research Center", image: "/site/research-center.png" },
};

/** Where an area sits on the stage, in grid squares. */
function at({ column, row, columns, rows }: Area): CSSProperties {
  return {
    left: `calc(var(--cell) * ${column})`,
    top: `calc(var(--cell) * ${row})`,
    width: `calc(var(--cell) * ${columns})`,
    height: `calc(var(--cell) * ${rows})`,
  };
}

/** The deployment grid: a line a square, and a brighter one every five. */
const GRID: CSSProperties = {
  backgroundImage: [
    "linear-gradient(to right, var(--line-bright) 1px, transparent 1px)",
    "linear-gradient(to bottom, var(--line-bright) 1px, transparent 1px)",
    "linear-gradient(to right, var(--line) 1px, transparent 1px)",
    "linear-gradient(to bottom, var(--line) 1px, transparent 1px)",
  ].join(","),
  backgroundSize: [
    "calc(var(--cell) * 5) 100%",
    "100% calc(var(--cell) * 5)",
    "var(--cell) 100%",
    "100% var(--cell)",
  ].join(","),
};

/** Blue is the player's and red is the enemy's: ground, towers, squads and rings. */
const TONES: Record<
  Side,
  { ground: string; label: string; tower: string; squad: string; ring: string }
> = {
  yours: {
    ground:
      "bg-panel/70 [--line-bright:rgb(136_176_236/0.4)] [--line:rgb(77_92_128/0.45)]",
    label:
      "text-text-dim/80 [--ground:color-mix(in_srgb,var(--color-panel)_70%,var(--color-void))]",
    tower: "border-edge-bright bg-signal-deep",
    squad: "border-sky bg-ice",
    ring: "border-sky/80 bg-sky/5",
  },
  enemy: {
    ground:
      "bg-red-500/10 [--line-bright:rgb(248_113_113/0.3)] [--line:rgb(248_113_113/0.16)]",
    label:
      "text-red-300/75 [--ground:color-mix(in_srgb,var(--color-red-500)_10%,var(--color-void))]",
    tower: "border-red-400 bg-red-950",
    // The wash goes over the portrait, so a squad of one shows its side too.
    squad:
      "border-red-500 bg-red-200 after:absolute after:inset-0 after:bg-red-500/25",
    ring: "border-red-400/80 bg-red-400/5",
  },
};

/**
 * The squad under the pointer, before it is set down: green on the player's
 * ground, red on the enemy's, and hazard stripes over a greyed squad where it
 * cannot stand. Red is taken by the enemy, so it cannot also mean "no".
 */
const GHOSTS: Record<Side | "blocked", { frame: string; face: string; wash: string }> = {
  yours: {
    frame: "outline-emerald-400",
    face: "",
    wash: "bg-emerald-400/40",
  },
  enemy: {
    frame: "outline-red-500",
    face: "",
    wash: "bg-red-600/50",
  },
  blocked: {
    frame: "outline-yellow-300",
    face: "brightness-50 grayscale",
    wash: "bg-[repeating-linear-gradient(135deg,rgb(253_224_71/0.95)_0_0.25rem,rgb(10_10_10/0.85)_0.25rem_0.5rem)]",
  },
};

type GroundProps = {
  area: Area;
  side: Side;
  /** Written top to bottom along a flank. A field is named beside it instead. */
  label?: string;
};

/**
 * A flank's name is written across its grid, whose lines would run straight
 * through the letters and are too close to them in brightness. These shadows
 * put the ground's own colour, the lines left out, two pixels around every
 * letter.
 */
const REACH = [-2, -1, 0, 1, 2];
const CLEAR_OF_LINES = REACH.flatMap((x) =>
  REACH.map((y) => `${x}px ${y}px var(--ground)`),
).join(", ");

/** A field or a flank: gridded ground a squad can stand on. */
function Ground({ area, side, label }: GroundProps) {
  return (
    <div
      style={{ ...at(area), ...GRID }}
      className={`absolute grid place-items-center border-r border-b border-(--line) ${TONES[side].ground}`}
    >
      {label && (
        <p
          style={{ textShadow: CLEAR_OF_LINES }}
          className={`font-display text-sm tracking-widest uppercase [writing-mode:vertical-rl] sm:text-base ${TONES[side].label}`}
        >
          {label}
        </p>
      )}
    </div>
  );
}

/**
 * A squad as it shows on the board: the unit's portrait, the one the roster
 * has, over the game's top-down picture of the squad. The portrait is as wide
 * as the squad's short side, so a squad of one is all portrait and a wide
 * squad shows its ranks to both sides.
 */
function SquadFace({ unit, turned }: { unit: BoardUnit; turned: boolean }) {
  const { image, width, height, footprint } = unit.formation;
  const side = Math.min(footprint.columns, footprint.rows);

  return (
    <>
      {footprint.columns !== footprint.rows && (
        <Image
          src={image}
          alt=""
          width={width}
          height={height}
          draggable={false}
          style={{
            width: `calc(var(--cell) * ${footprint.columns})`,
            height: `calc(var(--cell) * ${footprint.rows})`,
          }}
          className={`absolute top-1/2 left-1/2 max-w-none -translate-1/2 ${
            turned ? "rotate-90" : ""
          }`}
        />
      )}
      <Image
        src={unit.thumbnail}
        alt=""
        width={174}
        height={174}
        sizes={`${side}rem`}
        quality={90}
        draggable={false}
        style={{ width: `calc(var(--cell) * ${side})` }}
        className="absolute top-1/2 left-1/2 aspect-square max-w-none -translate-1/2 object-cover"
      />
    </>
  );
}

type RangeRingProps = {
  unit: BoardUnit;
  area: Area;
  side: Side;
  /** How many metres a square is. */
  metres: number;
};

/** How far a unit reaches, as a circle around the middle of its squad. */
function RangeRing({ unit, area, side, metres }: RangeRingProps) {
  if (unit.range === "melee") return null;

  const radius = unit.range / metres;

  return (
    <div
      style={at({
        column: area.column + area.columns / 2 - radius,
        row: area.row + area.rows / 2 - radius,
        columns: radius * 2,
        rows: radius * 2,
      })}
      className={`pointer-events-none absolute z-20 rounded-full border ${TONES[side].ring}`}
    />
  );
}

type BoardStageProps = {
  seat: Seat;
  /** How many metres one side of a square is. */
  metres: number;
  squads: Squad[];
  unitsBySlug: Map<string, BoardUnit>;
  /** The unit being set down, if one is. */
  armed?: { unit: BoardUnit; turned: boolean };
  /** The key of the squad that is picked. */
  selected?: string;
  onPlace: (square: Square) => void;
  onMove: (key: string, square: Square) => void;
  onSelect: (key?: string) => void;
};

/**
 * The battlefield as one player sees it from above: that player's field at
 * the bottom with the enemy's flanks beside it, and above it the enemy's
 * field with the player's own flanks beside that. A squad can stand on any of
 * them, and belongs to whoever deploys there.
 */
export function BoardStage({
  seat,
  metres,
  squads,
  unitsBySlug,
  armed,
  selected,
  onPlace,
  onMove,
  onSelect,
}: BoardStageProps) {
  // The square under the pointer, and the squad being dragged with the
  // squares between its corner and the pointer.
  const [pointer, setPointer] = useState<Square>();
  const [drag, setDrag] = useState<{ key: string; dx: number; dy: number }>();

  const placed = squads.flatMap((squad) => {
    const unit = unitsBySlug.get(squad.unit);
    if (!unit) return [];

    const area: Area = { ...squad, ...footprintOf(unit, squad.turned) };
    return { key: squadKey(squad), squad, unit, area };
  });
  const dragged = placed.find(({ key }) => key === drag?.key);

  function free(area: Area, ignore?: string): boolean {
    const taken = placed.filter(({ key }) => key !== ignore);
    return isFree(seat, taken.map((other) => other.area), area);
  }

  /** The block a unit would take with its middle on a square. */
  function around(square: Square, unit: BoardUnit, turned: boolean): Area {
    const size = footprintOf(unit, turned);

    return {
      column: square.column - Math.floor(size.columns / 2),
      row: square.row - Math.floor(size.rows / 2),
      ...size,
    };
  }

  // What the pointer would set down, and whether it can.
  let ghost:
    | { unit: BoardUnit; turned: boolean; area: Area; free: boolean }
    | undefined;

  if (pointer && dragged && drag) {
    const area = {
      ...dragged.area,
      column: pointer.column - drag.dx,
      row: pointer.row - drag.dy,
    };
    ghost = {
      unit: dragged.unit,
      turned: dragged.squad.turned,
      area,
      free: free(area, dragged.key),
    };
  } else if (pointer && armed) {
    const area = around(pointer, armed.unit, armed.turned);
    ghost = { ...armed, area, free: free(area) };
  }

  const picked = placed.find(({ key }) => key === selected);

  // A squad that cannot stand where the pointer is reaches nothing from there.
  const ringed = ghost ? (ghost.free ? ghost : undefined) : picked;
  const ghostLook =
    ghost && GHOSTS[ghost.free ? sideOf(seat, ghost.area) : "blocked"];

  // The strip of ground between the two fields, as wide as they are.
  const between: Area = {
    ...seat.field,
    row: seat.enemy.row + seat.enemy.rows,
    rows: seat.field.row - seat.enemy.row - seat.enemy.rows,
  };

  function squareAt(event: PointerEvent<HTMLDivElement>): Square {
    const box = event.currentTarget.getBoundingClientRect();
    const size = box.width / seat.columns;

    return {
      column: Math.floor((event.clientX - box.left) / size),
      row: Math.floor((event.clientY - box.top) / size),
    };
  }

  function press(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;

    const square = squareAt(event);
    setPointer(square);
    if (armed) return;

    const hit = placed.find(({ area }) => contains(area, square));
    if (!hit) return;

    // Keeps the drag going when the pointer leaves the board.
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      key: hit.key,
      dx: square.column - hit.area.column,
      dy: square.row - hit.area.row,
    });
    onSelect(hit.key);
  }

  function track(event: PointerEvent<HTMLDivElement>) {
    const square = squareAt(event);

    if (square.column !== pointer?.column || square.row !== pointer?.row) {
      setPointer(square);
    }
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;

    const square = squareAt(event);

    if (dragged && drag) {
      const corner = {
        column: square.column - drag.dx,
        row: square.row - drag.dy,
      };
      const moved = squadKey(corner) !== dragged.key;

      if (moved && free({ ...dragged.area, ...corner }, dragged.key)) {
        onMove(dragged.key, corner);
      }
    } else if (armed) {
      const area = around(square, armed.unit, armed.turned);
      if (free(area)) onPlace(area);
    } else if (!placed.some(({ area }) => contains(area, square))) {
      onSelect(undefined);
    }

    setDrag(undefined);
    // A finger does not hover, so nothing should stay under it.
    if (event.pointerType !== "mouse") setPointer(undefined);
  }

  function leave() {
    setDrag(undefined);
    setPointer(undefined);
  }

  return (
    <div
      onPointerDown={press}
      onPointerMove={track}
      onPointerUp={release}
      onPointerLeave={leave}
      onPointerCancel={leave}
      style={
        {
          "--columns": seat.columns,
          "--rows": seat.rows,
        } as CSSProperties
      }
      className={`relative h-[calc(var(--cell)*var(--rows))] w-[calc(var(--cell)*var(--columns))] overflow-hidden bg-void select-none [--cell:max(0.625rem,round(down,min(calc(100cqw/var(--columns)),0.875rem),1px))] ${
        ghost && !ghost.free
          ? "cursor-not-allowed"
          : armed
            ? "cursor-crosshair"
            : ""
      }`}
    >
      <Ground area={seat.enemy} side="enemy" />
      {seat.flanks.map((flank) => (
        <Ground key={flank.side} area={flank} side="yours" label="Your flank" />
      ))}

      <Ground area={seat.field} side="yours" />
      {seat.enemyFlanks.map((flank) => (
        <Ground key={flank.side} area={flank} side="enemy" label="Enemy flank" />
      ))}

      {/* The fields are named on the ground between them, where no squad can stand on the words. */}
      <p
        style={at(between)}
        className={`absolute flex items-center gap-6 px-1.5 font-display text-xs leading-none tracking-widest uppercase ${
          // Away from the end that names the teammate.
          !seat.ally
            ? "justify-center"
            : seat.ally.side === "left"
              ? "justify-end"
              : "justify-start"
        }`}
      >
        <span className="flex items-center gap-1 text-red-300/80">
          <ChevronDownIcon className="size-3.5 rotate-180" />
          Enemy field
        </span>
        <span className="flex items-center gap-1 text-ice/80">
          <ChevronDownIcon className="size-3.5" />
          Your field
        </span>
      </p>

      {seat.ally && (
        <>
          {/* The edge of the field the teammate is beyond. */}
          <div
            style={at({
              ...seat.field,
              column:
                seat.ally.side === "left"
                  ? seat.field.column
                  : seat.field.column + seat.field.columns,
              columns: 0,
            })}
            className={`absolute z-10 w-0.5! bg-ice ${
              seat.ally.side === "left" ? "" : "-ml-0.5"
            }`}
          />
          {/* Named at its end of the ground between the two fields. */}
          <p
            style={at(between)}
            className={`absolute flex items-center gap-1 px-1.5 font-display text-xs leading-none tracking-widest text-ice uppercase ${
              seat.ally.side === "left" ? "" : "flex-row-reverse"
            }`}
          >
            <ChevronDownIcon
              className={`size-3.5 ${
                seat.ally.side === "left" ? "rotate-90" : "-rotate-90"
              }`}
            />
            Teammate
          </p>
        </>
      )}

      {(["yours", "enemy"] as const).map((side) =>
        (side === "yours" ? seat.towers : seat.enemyTowers).map((tower) => {
          const name = `${side === "yours" ? "Your" : "Enemy"} ${TOWERS[tower.kind].name}`;

          return (
            <div
              key={`${side} ${tower.kind}`}
              title={name}
              style={at(tower)}
              className={`absolute border ${TONES[side].tower}`}
            >
              <Image
                src={TOWERS[tower.kind].image}
                alt={name}
                width={256}
                height={256}
                sizes="2rem"
                draggable={false}
                className="size-full object-contain"
              />
            </div>
          );
        }),
      )}

      {ringed && (
        <RangeRing
          unit={ringed.unit}
          area={ringed.area}
          side={sideOf(seat, ringed.area)}
          metres={metres}
        />
      )}

      {placed.map(({ key, squad, unit, area }) => {
        const side = sideOf(seat, area);
        const name = side === "enemy" ? `Enemy ${unit.name}` : unit.name;

        return (
          <button
            key={key}
            type="button"
            title={name}
            aria-label={`${name}, column ${area.column + 1}, row ${area.row + 1}`}
            aria-pressed={key === selected}
            onFocus={() => onSelect(key)}
            style={at(area)}
            className={`absolute z-10 touch-none overflow-hidden border shadow-[0_0_0_1px_var(--color-void)] outline-offset-0 aria-pressed:z-30 aria-pressed:outline-2 aria-pressed:outline-white ${TONES[side].squad} ${
              armed ? "pointer-events-none" : "cursor-grab"
            } ${key === dragged?.key ? "opacity-30" : ""}`}
          >
            <SquadFace unit={unit} turned={squad.turned} />
          </button>
        );
      })}

      {ghost && ghostLook && squadKey(ghost.area) !== dragged?.key && (
        <div
          style={at(ghost.area)}
          className={`pointer-events-none absolute z-40 overflow-hidden bg-ice outline-2 ${ghostLook.frame}`}
        >
          <div className={`absolute inset-0 ${ghostLook.face}`}>
            <SquadFace unit={ghost.unit} turned={ghost.turned} />
          </div>
          <div className={`absolute inset-0 ${ghostLook.wash}`} />
        </div>
      )}
    </div>
  );
}
