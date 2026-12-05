"use client";

import Image from "next/image";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { RunningNumber } from "@/components/running-number";
import type { Area, BoardUnit, Seat, Square } from "@/lib/boards";
import {
  contains,
  footprintOf,
  isFree,
  sideOf,
  squadKey,
  type Side,
  type Squad,
  type Standing,
} from "@/lib/placement";
import { AGAINST, ringsOf, type Reach } from "@/lib/reach";

/** The two core buildings, by the names the game gives them. */
const TOWERS = {
  "command-center": { name: "Command Center", image: "/site/command-center.png" },
  "research-center": { name: "Research Center", image: "/site/research-center.png" },
};

/** How many squares the light around a tower reaches past it. */
const GLOW = 1.5;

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

/**
 * Blue is the player's and red is the enemy's: ground, towers, buildings,
 * squads and rings. What is built has a white frame, which no squad has, and
 * a tower has a faint light around it as well, so it is found at a glance.
 */
const TONES: Record<
  Side,
  {
    ground: string;
    label: string;
    tower: string;
    glow: string;
    building: string;
    wall: string;
    squad: string;
    ring: string;
    reach: string;
  }
> = {
  yours: {
    ground:
      "bg-panel/70 [--line-bright:rgb(136_176_236/0.4)] [--line:rgb(77_92_128/0.45)]",
    label:
      "text-text-dim/80 [--ground:color-mix(in_srgb,var(--color-panel)_70%,var(--color-void))]",
    tower: "border-white bg-sky",
    glow: "bg-[radial-gradient(closest-side,rgb(168_200_253/0.3),transparent)]",
    building: "border-white bg-ice",
    wall: "border-void bg-linear-to-b from-white to-edge-bright",
    squad: "border-sky bg-ice",
    ring: "border-sky/80 bg-sky/5",
    reach: "border-sky/70 text-sky",
  },
  enemy: {
    ground:
      "bg-red-500/10 [--line-bright:rgb(248_113_113/0.3)] [--line:rgb(248_113_113/0.16)]",
    label:
      "text-red-300/75 [--ground:color-mix(in_srgb,var(--color-red-500)_10%,var(--color-void))]",
    tower: "border-red-100 bg-red-300",
    glow: "bg-[radial-gradient(closest-side,rgb(248_113_113/0.3),transparent)]",
    building:
      "border-red-100 bg-red-200 after:absolute after:inset-0 after:bg-red-500/25",
    wall: "border-void bg-linear-to-b from-red-200 to-red-500",
    // The wash goes over the portrait, so a squad of one shows its side too.
    squad:
      "border-red-500 bg-red-200 after:absolute after:inset-0 after:bg-red-500/25",
    ring: "border-red-400/80 bg-red-400/5",
    reach: "border-red-400/70 text-red-200",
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
 * has, whole and as wide as the squad's short side. The portrait is what a
 * unit is known by, so nothing is drawn over it. The squares a long squad
 * has left over show the same picture out of focus and darkened, which keeps
 * the unit's colours from end to end and leaves the portrait the one thing
 * to look at.
 */
function SquadFace({ unit }: { unit: BoardUnit }) {
  const { columns, rows } = unit.formation.footprint;
  const side = Math.min(columns, rows);
  const portrait = {
    src: unit.thumbnail,
    width: 174,
    height: 174,
    // A square is 1.125rem at its largest.
    sizes: `${side * 1.125}rem`,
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
        style={{ width: `calc(var(--cell) * ${side})` }}
        className={`absolute top-1/2 left-1/2 aspect-square max-w-none -translate-1/2 object-cover ${
          columns !== rows ? "shadow-[0_0_0_1px_rgb(0_0_0/0.55)]" : ""
        }`}
      />
    </>
  );
}

/** A squad's level above the first, in its corner, as large as a square allows. */
function LevelBadge({ level = 1 }: { level?: number }) {
  if (level <= 1) return null;

  return (
    <span className="absolute right-0 bottom-0 z-10 grid min-w-(--cell) place-items-center bg-void/85 px-px text-[length:calc(var(--cell)*0.85)] leading-none font-semibold text-credit-soft tabular-nums">
      {level}
    </span>
  );
}

/** What a squad is called: whose it is, its unit and its level above the first. */
function nameOf(unit: BoardUnit, { level = 1 }: Squad, side: Side): string {
  return `${side === "enemy" ? "Enemy " : ""}${unit.name}${
    level > 1 ? `, level ${level}` : ""
  }`;
}

/** How many squares from the board's edge a name is centred, at the nearest. */
const TAG_ROOM = 5;

type NameTagProps = {
  name: string;
  area: Area;
  side: Side;
  /** How many columns the stage has. */
  columns: number;
};

/**
 * The name of the squad under the pointer, over the squad, or under it at the
 * top of the board, where there is no room over it.
 */
function NameTag({ name, area, side, columns }: NameTagProps) {
  const under = area.row < 2;
  const middle = area.column + area.columns / 2;

  return (
    <p
      aria-hidden
      style={at({
        column: Math.min(columns - TAG_ROOM, Math.max(TAG_ROOM, middle)),
        row: under ? area.row + area.rows : area.row,
        columns: 0,
        rows: 0,
      })}
      className="pointer-events-none absolute z-40"
    >
      <span
        className={`absolute -translate-x-1/2 border bg-void/95 px-1.5 py-0.5 text-sm leading-none font-semibold whitespace-nowrap ${
          under ? "top-1" : "bottom-1"
        } ${TONES[side].reach}`}
      >
        {name}
      </span>
    </p>
  );
}

type RangeRingsProps = {
  reach: Reach;
  area: Area;
  side: Side;
  /** How many metres a square is. */
  metres: number;
  /** How many rows the stage has. */
  rows: number;
  /**
   * Set for a squad that stands on the board. Its rings then grow and shrink
   * to a new reach, where the rings of a squad under the pointer keep up
   * with it.
   */
  settled: boolean;
};

/**
 * How far a squad reaches, as a circle around its middle with the metres
 * written on it. A squad that reaches further in the air than on the ground,
 * or the other way, has a circle for each, and the one for aircraft is dashed.
 */
function RangeRings({ reach, area, side, metres, rows, settled }: RangeRingsProps) {
  const middle = {
    column: area.column + area.columns / 2,
    row: area.row + area.rows / 2,
  };
  // The metres are written where the ring faces the other half of the board.
  const facing = middle.row < rows / 2 ? 1 : -1;
  const glide = settled
    ? "transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none"
    : "";

  return ringsOf(reach).map(({ against, metres: range }) => {
    const radius = range / metres;
    // A ring that runs off the board is named at the board's edge.
    const row = Math.min(rows - 1, Math.max(1, middle.row + facing * radius));

    return (
      <div key={against === "air" ? "air" : "main"} aria-hidden>
        <div
          style={at({
            column: middle.column - radius,
            row: middle.row - radius,
            columns: radius * 2,
            rows: radius * 2,
          })}
          className={`pointer-events-none absolute z-20 rounded-full border ${
            against === "air" ? "border-dashed" : ""
          } ${TONES[side].ring} ${glide}`}
        />
        {/* A point on the ring, with the words centred on it. */}
        <p
          style={at({ column: middle.column, row, columns: 0, rows: 0 })}
          className={`pointer-events-none absolute z-30 ${glide}`}
        >
          <span
            className={`absolute -translate-1/2 border bg-void/90 px-1 py-0.5 text-sm leading-none font-semibold whitespace-nowrap ${TONES[side].reach}`}
          >
            {AGAINST[against] && `${AGAINST[against]} `}
            <RunningNumber value={`${range} m`} />
          </span>
        </p>
      </div>
    );
  });
}

type BoardStageProps = {
  seat: Seat;
  /** How many metres one side of a square is. */
  metres: number;
  squads: Squad[];
  unitsBySlug: Map<string, BoardUnit>;
  /** The buildings that stand, beyond the towers. No squad can stand on one. */
  buildings: Standing[];
  /** The unit being set down, if one is, with what its next squad is set down with. */
  armed?: { unit: BoardUnit; turned: boolean; level?: number; item?: string };
  /** The key of the squad that is picked. */
  selected?: string;
  /** How far a squad reaches on a side of the board. Nothing for a melee unit. */
  reachOf: (
    squad: Pick<Squad, "unit" | "level" | "item">,
    side: Side,
  ) => Reach | undefined;
  onPlace: (square: Square) => void;
  onMove: (key: string, square: Square) => void;
  onSelect: (key?: string) => void;
  /** Goes to the controls of the squad that is picked. */
  onEdit: () => void;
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
  buildings,
  armed,
  selected,
  reachOf,
  onPlace,
  onMove,
  onSelect,
  onEdit,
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
    const taken = [...placed.filter(({ key }) => key !== ignore), ...buildings];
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

  // What the pointer would set down, and whether it can. A squad being moved
  // keeps its level and its item. One being set down has the ones chosen for
  // it.
  let ghost:
    | {
        unit: BoardUnit;
        turned: boolean;
        area: Area;
        free: boolean;
        squad: Pick<Squad, "unit" | "level" | "item">;
      }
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
      squad: dragged.squad,
    };
  } else if (pointer && armed) {
    const area = around(pointer, armed.unit, armed.turned);
    ghost = {
      unit: armed.unit,
      turned: armed.turned,
      area,
      free: free(area),
      squad: { unit: armed.unit.slug, level: armed.level, item: armed.item },
    };
  }

  const picked = placed.find(({ key }) => key === selected);
  // The squad the pointer rests on is named beside it. The one that is picked
  // is named at the top of the screen already.
  const hovered =
    pointer && !ghost
      ? placed.find(
          ({ key, area }) => key !== selected && contains(area, pointer),
        )
      : undefined;

  // A squad that cannot stand where the pointer is reaches nothing from there.
  // It reaches as its side does, which is the side of the ground under it.
  const ringed = ghost ? (ghost.free ? ghost : undefined) : picked;
  const ringedSide = ringed && sideOf(seat, ringed.area);
  const reach = ringed && ringedSide && reachOf(ringed.squad, ringedSide);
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
      className={`relative h-[calc(var(--cell)*var(--rows))] w-[calc(var(--cell)*var(--columns))] overflow-hidden bg-void select-none [--cell:max(0.625rem,round(down,min(calc(100cqw/var(--columns)),1.125rem),1px))] ${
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
            <div key={`${side} ${tower.kind}`}>
              <div
                aria-hidden
                style={at({
                  column: tower.column - GLOW,
                  row: tower.row - GLOW,
                  columns: tower.columns + GLOW * 2,
                  rows: tower.rows + GLOW * 2,
                })}
                className={`pointer-events-none absolute rounded-full ${TONES[side].glow}`}
              />
              <div
                title={name}
                style={at(tower)}
                className={`absolute border-2 shadow-[0_0_0_1px_var(--color-void)] ${TONES[side].tower}`}
              >
                <Image
                  src={TOWERS[tower.kind].image}
                  alt={name}
                  width={256}
                  height={256}
                  sizes="2.25rem"
                  draggable={false}
                  className="size-full object-contain"
                />
              </div>
            </div>
          );
        }),
      )}

      {buildings.map(({ building, side, area }) => {
        const name = `${side === "yours" ? "Your" : "Enemy"} ${building.name}`;

        // One of several pieces is drawn as them, side by side on its squares.
        return building.blocks > 1 ? (
          <div
            key={`${side} ${building.site}`}
            role="img"
            aria-label={name}
            title={name}
            style={at(area)}
            className="absolute flex"
          >
            {Array.from({ length: building.blocks }, (_, block) => (
              <span key={block} className={`flex-1 border ${TONES[side].wall}`} />
            ))}
          </div>
        ) : (
          <div
            key={`${side} ${building.site}`}
            title={name}
            style={at(area)}
            className={`absolute overflow-hidden border-2 shadow-[0_0_0_1px_var(--color-void)] ${TONES[side].building}`}
          >
            <Image
              src={building.icon}
              alt={name}
              width={174}
              height={174}
              sizes="2.25rem"
              quality={90}
              draggable={false}
              className="size-full object-cover"
            />
          </div>
        );
      })}

      {ringed && ringedSide && reach && (
        <RangeRings
          // A squad that is picked next starts with rings of its own.
          key={ghost ? "ghost" : squadKey(ringed.area)}
          reach={reach}
          area={ringed.area}
          side={ringedSide}
          metres={metres}
          rows={seat.rows}
          settled={!ghost}
        />
      )}

      {placed.map(({ key, squad, unit, area }) => {
        const side = sideOf(seat, area);
        const { level = 1 } = squad;

        return (
          <button
            key={key}
            type="button"
            aria-label={`${nameOf(unit, squad, side)}, column ${area.column + 1}, row ${area.row + 1}`}
            aria-pressed={key === selected}
            onFocus={() => onSelect(key)}
            // Pressed from the keyboard, which picked the squad by coming to
            // it. Tab would pick every squad on the way to the controls.
            onClick={(event) => {
              if (event.detail === 0) onEdit();
            }}
            style={at(area)}
            className={`absolute z-10 touch-none overflow-hidden border shadow-[0_0_0_1px_var(--color-void)] outline-offset-0 aria-pressed:z-30 aria-pressed:outline-2 aria-pressed:outline-white ${TONES[side].squad} ${
              armed ? "pointer-events-none" : "cursor-grab"
            } ${key === dragged?.key ? "opacity-30" : ""}`}
          >
            <SquadFace unit={unit} />
            <LevelBadge level={level} />
          </button>
        );
      })}

      {hovered && (
        <NameTag
          name={nameOf(hovered.unit, hovered.squad, sideOf(seat, hovered.area))}
          area={hovered.area}
          side={sideOf(seat, hovered.area)}
          columns={seat.columns}
        />
      )}

      {ghost && ghostLook && squadKey(ghost.area) !== dragged?.key && (
        <div
          style={at(ghost.area)}
          className={`pointer-events-none absolute z-40 overflow-hidden bg-ice outline-2 ${ghostLook.frame}`}
        >
          <div className={`absolute inset-0 ${ghostLook.face}`}>
            <SquadFace unit={ghost.unit} />
          </div>
          <div className={`absolute inset-0 ${ghostLook.wash}`} />
          <LevelBadge level={ghost.squad.level} />
        </div>
      )}
    </div>
  );
}
