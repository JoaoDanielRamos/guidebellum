"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ChevronDownIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import type { Side, Squad } from "@/lib/board/layout";
import {
  contains,
  footprintOf,
  isFree,
  shifted,
  sideOf,
  squadKey,
  type Shift,
  type Standing,
} from "@/lib/board/placement";
import { AGAINST, ringsOf, type Reach } from "@/lib/board/reach";
import type { Area, BoardUnit, Seat, Square, Tower } from "@/lib/board/types";

/** The two core buildings, by the names the game gives them. */
const TOWERS = {
  "command-center": {
    name: "Command Center",
    image: "/site/command-center.png",
  },
  "research-center": {
    name: "Research Center",
    image: "/site/research-center.png",
  },
};

/** How many squares the light around a tower reaches past it. */
const GLOW = 1.5;

/**
 * A tower's plate: gold on both sides, a colour neither side has, so the four
 * are found at a glance. The light around it says whose it is.
 */
const PLATE =
  "border-white bg-[radial-gradient(circle_at_50%_40%,#ffd27a,var(--color-credit))]";

/** Where an area sits on the stage, in grid squares. */
function at({ column, row, columns, rows }: Area): CSSProperties {
  return {
    left: `calc(var(--cell) * ${column})`,
    top: `calc(var(--cell) * ${row})`,
    width: `calc(var(--cell) * ${columns})`,
    height: `calc(var(--cell) * ${rows})`,
  };
}

/**
 * The deployment grid: a faint line a square, as the game draws its own, with
 * nothing to set every fifth square apart.
 */
const GRID: CSSProperties = {
  backgroundImage: [
    "linear-gradient(to right, var(--line) 1px, transparent 1px)",
    "linear-gradient(to bottom, var(--line) 1px, transparent 1px)",
  ].join(","),
  backgroundSize: ["var(--cell) 100%", "100% var(--cell)"].join(","),
};

/**
 * Blue is the player's and red is the enemy's: ground, towers, buildings,
 * squads and rings. What is built has a white frame, which no squad has. A
 * tower has a plate of its own, `PLATE`, and a faint light in its side's
 * colour around it.
 */
const TONES: Record<
  Side,
  {
    ground: string;
    edge: string;
    label: string;
    glow: string;
    building: string;
    wall: string;
    squad: string;
    ring: string;
    reach: string;
    mark: string;
  }
> = {
  yours: {
    ground:
      "bg-(--ground) [--ground:color-mix(in_srgb,var(--color-panel)_70%,var(--color-void))] [--line:rgb(77_92_128/0.45)]",
    edge: "border-edge-bright/55",
    label: "text-text-dim/80",
    glow: "bg-[radial-gradient(closest-side,rgb(168_200_253/0.3),transparent)]",
    building: "border-white bg-ice",
    wall: "border-void bg-linear-to-b from-white to-edge-bright",
    squad: "border-sky bg-ice",
    ring: "border-sky/80 bg-sky/5",
    reach: "border-sky/70 text-sky",
    mark: "text-edge-bright/60",
  },
  enemy: {
    ground:
      "bg-(--ground) [--ground:color-mix(in_srgb,var(--color-red-500)_10%,var(--color-void))] [--line:rgb(248_113_113/0.16)]",
    edge: "border-[rgb(248_113_113/0.5)]",
    label: "text-red-300/75",
    glow: "bg-[radial-gradient(closest-side,rgb(248_113_113/0.3),transparent)]",
    building:
      "border-red-100 bg-red-200 after:absolute after:inset-0 after:bg-red-500/25",
    wall: "border-void bg-linear-to-b from-red-200 to-red-500",
    // The wash goes over the portrait, so a squad of one shows its side too.
    squad:
      "border-red-500 bg-red-200 after:absolute after:inset-0 after:bg-red-500/25",
    ring: "border-red-400/80 bg-red-400/5",
    reach: "border-red-400/70 text-red-200",
    mark: "text-red-400/55",
  },
};

/**
 * The squad under the pointer, before it is set down: green on the player's
 * ground, red on the enemy's, and hazard stripes over a greyed squad where it
 * cannot stand. Red is taken by the enemy, so it cannot also mean "no". In a
 * group that cannot move, the squads that could stand where they are going
 * are greyed in the same frame, without the stripes, so the one in the way
 * is the one that stands out.
 */
const GHOSTS: Record<
  Side | "blocked" | "held",
  { frame: string; face: string; wash: string }
> = {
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
  held: {
    frame: "outline-yellow-300",
    face: "brightness-50 grayscale",
    wash: "",
  },
};

/** How far, in squares, the pointer has to go before a press becomes a box. */
const BOX_AFTER = 0.3;

/** A point on the stage, in squares from its top left, with fractions. */
type Point = { x: number; y: number };

/** The area between two points, in squares with fractions. */
function boxOf(from: Point, to: Point): Area {
  return {
    column: Math.min(from.x, to.x),
    row: Math.min(from.y, to.y),
    columns: Math.abs(to.x - from.x),
    rows: Math.abs(to.y - from.y),
  };
}

function touches(a: Area, b: Area): boolean {
  return (
    a.column < b.column + b.columns &&
    b.column < a.column + a.columns &&
    a.row < b.row + b.rows &&
    b.row < a.row + a.rows
  );
}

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

/** Half the side of the room the H between the towers has, in squares. */
const PAD = 3;

type MarksProps = { field: Area; towers: Tower[]; side: Side };

/**
 * What the game paints on a field to find its middle by: the H of the landing
 * pad between the two towers, and a line down the middle with arrowheads
 * towards the other side. All of it lies on the ground, under whatever stands
 * on the field.
 */
function Marks({ field, towers, side }: MarksProps) {
  const [left, right] = towers;
  if (!left || !right) return null;

  // The middle the game marks is the one between the towers, which a field
  // cut short on one side does not share.
  const middle = (left.column + right.column + right.columns) / 2;
  const row = left.row + left.rows / 2;
  // Towards the other side: up the stage for the player, down it for the enemy.
  const ahead = side === "yours" ? -1 : 1;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 ${TONES[side].mark}`}
    >
      <div
        style={at({
          column: middle,
          row: field.row,
          columns: 0,
          rows: field.rows,
        })}
        className="absolute border-l border-dashed border-current"
      />
      <svg
        viewBox="0 0 30 35"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        style={at({
          column: middle - 1.5,
          row: ahead < 0 ? row - PAD - 5.5 : row + PAD + 2,
          columns: 3,
          rows: 3.5,
        })}
        className={`absolute ${ahead < 0 ? "" : "rotate-180"}`}
      >
        <polyline points="3,15 15,3 27,15" />
        <polyline points="3,32 15,20 27,32" />
      </svg>
      <div
        style={at({
          column: middle - PAD,
          row: row - PAD,
          columns: PAD * 2,
          rows: PAD * 2,
        })}
        className="absolute grid place-items-center"
      >
        <span className="font-display text-[length:calc(var(--cell)*3.5)] leading-none">
          H
        </span>
      </div>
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
 *
 * `asIs` has the file itself sent, where the page shows the same file
 * elsewhere at about its own size.
 */
function SquadFace({ unit, asIs }: { unit: StageUnit; asIs?: boolean }) {
  const { columns, rows } = unit.formation.footprint;
  const side = Math.min(columns, rows);
  const portrait = {
    src: unit.thumbnail,
    width: 174,
    height: 174,
    unoptimized: asIs,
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
function nameOf(unit: StageUnit, { level = 1 }: Squad, side: Side): string {
  return `${side === "enemy" ? "Enemy " : ""}${unit.name}${
    level > 1 ? `, level ${level}` : ""
  }`;
}

/** How many squares from the board's edge a name is centred, at the nearest. */
const TAG_ROOM = 5;

/** A tech or an item under a squad's name: what it is called, and its picture. */
export type NotePick = { name: string; icon: string };

/** What a board that is only looked at says of a squad, under its name. */
export type SquadNote = { techs: NotePick[]; item?: NotePick };

/** The ground under a pick's picture, as the lists beside the board have it. */
const NOTE_GROUND = { tech: "bg-steel", item: "bg-row" };

/** A line of a tag: a pick's picture and its name. */
const PICK = "mt-1.5 flex items-center gap-2 text-sm leading-none text-text";

/** A pick's picture in a small square, before its name. */
function NoteIcon({
  icon,
  art,
}: {
  icon: string;
  art: keyof typeof NOTE_GROUND;
}) {
  return (
    <span className={`block size-7 shrink-0 p-0.5 ${NOTE_GROUND[art]}`}>
      <Image
        src={icon}
        alt=""
        width={128}
        height={128}
        unoptimized
        className="size-full object-contain"
      />
    </span>
  );
}

type NameTagProps = {
  name: string;
  note?: SquadNote;
  area: Area;
  side: Side;
  /** How many columns the stage has. */
  columns: number;
};

/**
 * The name of the squad under the pointer, over the squad, or under it at the
 * top of the board, where there is no room over it.
 */
function NameTag({ name, note, area, side, columns }: NameTagProps) {
  const picks = (note?.techs.length ?? 0) + (note?.item ? 1 : 0);
  // A tag with picks under the name is tall, and needs more room over it.
  const under = area.row < 2 + picks * 3;
  const middle = area.column + area.columns / 2;
  const place = `absolute -translate-x-1/2 border whitespace-nowrap ${
    under ? "top-1" : "bottom-1"
  } ${TONES[side].reach}`;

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
      {picks === 0 ? (
        <span
          className={`${place} bg-void/95 px-1.5 py-0.5 text-sm leading-none font-semibold`}
        >
          {name}
        </span>
      ) : (
        // With picks to list it is a card, as the site's tooltips are: the
        // name over a line, and room and a shadow around it.
        <span
          className={`${place} bg-void px-2.5 pt-2 pb-2.5 shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.6)]`}
        >
          <span className="block border-b border-current/25 pb-1.5 font-display text-xs leading-none">
            {name}
          </span>
          {note?.techs.map((tech) => (
            <span key={tech.name} className={PICK}>
              <NoteIcon icon={tech.icon} art="tech" />
              {tech.name}
            </span>
          ))}
          {note?.item && (
            <span className={PICK}>
              <NoteIcon icon={note.item.icon} art="item" />
              <span>
                <span className="text-text-dim">Item</span> {note.item.name}
              </span>
            </span>
          )}
        </span>
      )}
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
function RangeRings({
  reach,
  area,
  side,
  metres,
  rows,
  settled,
}: RangeRingsProps) {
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

/** What the stage draws of a unit: its name, its picture and its shape. */
export type StageUnit = Pick<
  BoardUnit,
  "slug" | "name" | "thumbnail" | "formation"
>;

type Shown = {
  seat: Seat;
  squads: Squad[];
  unitsBySlug: Map<string, StageUnit>;
  /** The buildings that stand, beyond the towers. No squad can stand on one. */
  buildings: Standing[];
};

/**
 * A board to look at: nothing on it is placed, moved, picked or edited, and
 * no ring is drawn. A squad still says what it is under the pointer, and
 * when the keyboard comes to it. Its pictures are sent as the files they are.
 */
type Viewed = Shown & {
  readOnly: true;
  /** What each squad's name tag says under the name, by the squad's key. */
  notes?: Record<string, SquadNote>;
};

type Edited = Shown & {
  readOnly?: false;
  /** How many metres one side of a square is. */
  metres: number;
  /** The unit being set down, if one is, with what its next squad is set down with. */
  armed?: { unit: StageUnit; turned: boolean; level?: number; item?: string };
  /** The keys of the squads that are picked. */
  selected: string[];
  /** How far a squad reaches on a side of the board. Nothing for a melee unit. */
  reachOf: (
    squad: Pick<Squad, "unit" | "level" | "item">,
    side: Side,
  ) => Reach | undefined;
  onPlace: (square: Square) => void;
  /** Moves the squads with these keys, all of them or none. */
  onMove: (keys: string[], by: Shift) => void;
  onSelect: (keys: string[]) => void;
  /** Goes to the controls of the squad that is picked. */
  onEdit: () => void;
};

type BoardStageProps = Edited | Viewed;

/** What is picked on a board that is only looked at. */
const NONE: string[] = [];

/**
 * The battlefield as one player sees it from above: that player's field at
 * the bottom with the enemy's flanks beside it, and above it the enemy's
 * field with the player's own flanks beside that. A squad can stand on any of
 * them, and belongs to whoever deploys there.
 */
export function BoardStage(props: BoardStageProps) {
  const { seat, squads, unitsBySlug, buildings } = props;
  // A board that is only looked at has nothing in hand and nothing picked.
  const editing = props.readOnly ? undefined : props;
  const notes = props.readOnly ? props.notes : undefined;
  const armed = editing?.armed;
  const selected = editing?.selected ?? NONE;

  // The square under the pointer; the squads being dragged, from the square
  // the press was on; and the box being drawn to pick squads, with the ones
  // that were picked before it if it adds to them.
  const [pointer, setPointer] = useState<Square>();
  const [drag, setDrag] = useState<{
    keys: string[];
    from: Square;
    /** The squad pressed, which is picked alone if the group is not moved. */
    hit: string;
    collapse: boolean;
  }>();
  const [box, setBox] = useState<{ from: Point; to: Point; kept: string[] }>();
  // On a board that is only looked at, the squad the keyboard has come to.
  const [focused, setFocused] = useState<string>();
  // Set while a press is going on, for a squad that gets the focus from it
  // to leave the picking to the press.
  const pressing = useRef(false);

  const placed = squads.flatMap((squad) => {
    const unit = unitsBySlug.get(squad.unit);
    if (!unit) return [];

    const area: Area = { ...squad, ...footprintOf(unit, squad.turned) };
    return { key: squadKey(squad), squad, unit, area };
  });

  function free(area: Area): boolean {
    const taken = [...placed, ...buildings];
    return isFree(
      seat,
      taken.map((other) => other.area),
      area,
    );
  }

  /** How far the squads being dragged are from where they started. */
  function shiftTo(square: Square, from: Square): Shift {
    return {
      columns: square.column - from.column,
      rows: square.row - from.row,
    };
  }

  /** Where the squads being dragged would go, with the pointer on `square`. */
  function movedTo(square: Square) {
    if (!drag) return [];

    const by = shiftTo(square, drag.from);
    if (by.columns === 0 && by.rows === 0) return [];

    const blocked = buildings.map(({ area }) => area);
    return shifted(seat, squads, drag.keys, unitsBySlug, by, blocked);
  }

  // What a box takes in as it is drawn: the squads it touches, with the ones
  // it adds to. They show as picked before the button is let go.
  const boxed =
    box &&
    boxOf(box.from, box.to).columns + boxOf(box.from, box.to).rows > BOX_AFTER
      ? boxOf(box.from, box.to)
      : undefined;
  const shown = box
    ? [
        ...new Set([
          ...box.kept,
          ...placed.flatMap(({ key, area }) =>
            boxed && touches(boxed, area) ? key : [],
          ),
        ]),
      ]
    : selected;

  /** The block a unit would take with its middle on a square. */
  function around(square: Square, unit: StageUnit, turned: boolean): Area {
    const size = footprintOf(unit, turned);

    return {
      column: square.column - Math.floor(size.columns / 2),
      row: square.row - Math.floor(size.rows / 2),
      ...size,
    };
  }

  // What the pointer would set down, and whether each can stand there. A
  // squad being moved keeps its level and its item. One being set down has
  // the ones chosen for it. A group moves as one, so one squad of it in the
  // way stops all of them.
  type Ghost = {
    unit: StageUnit;
    area: Area;
    free: boolean;
    squad: Pick<Squad, "unit" | "level" | "item">;
  };
  let ghosts: Ghost[] = [];

  if (pointer && drag) {
    ghosts = movedTo(pointer).flatMap(({ to, free }) => {
      const unit = unitsBySlug.get(to.unit);
      return unit
        ? {
            unit,
            area: { ...to, ...footprintOf(unit, to.turned) },
            free,
            squad: to,
          }
        : [];
    });
  } else if (pointer && armed) {
    const area = around(pointer, armed.unit, armed.turned);
    ghosts = [
      {
        unit: armed.unit,
        area,
        free: free(area),
        squad: { unit: armed.unit.slug, level: armed.level, item: armed.item },
      },
    ];
  }
  const allFree = ghosts.every((ghost) => ghost.free);

  // One squad picked shows its range and is named at the top of the screen.
  const picked =
    selected.length === 1
      ? placed.find(({ key }) => key === selected[0])
      : undefined;
  // The squad the pointer rests on is named beside it, unless it is the one
  // named at the top of the screen already.
  const hovered =
    pointer && !drag && !box && ghosts.length === 0
      ? placed.find(
          ({ key, area }) => key !== picked?.key && contains(area, pointer),
        )
      : undefined;
  // The pointer's squad is the one named, and the keyboard's where it rests on none.
  const named = hovered ?? placed.find(({ key }) => key === focused);

  // A squad that cannot stand where the pointer is reaches nothing from there.
  // It reaches as its side does, which is the side of the ground under it. The
  // rings of a whole group would hide the board, so a group shows none.
  const ghost = ghosts.length === 1 ? ghosts[0] : undefined;
  const ringed = ghosts.length > 0 ? (ghost?.free ? ghost : undefined) : picked;
  const ringedSide = ringed && sideOf(seat, ringed.area);
  const reach =
    ringed && ringedSide && editing?.reachOf(ringed.squad, ringedSide);

  function lookOf({ free, area }: Ghost) {
    if (!free) return GHOSTS.blocked;
    return allFree ? GHOSTS[sideOf(seat, area)] : GHOSTS.held;
  }

  // The strip of ground between the two fields, as wide as they are.
  const between: Area = {
    ...seat.field,
    row: seat.enemy.row + seat.enemy.rows,
    rows: seat.field.row - seat.enemy.row - seat.enemy.rows,
  };

  /** Where the pointer is on the stage, in squares, kept on the board. */
  function pointAt(event: PointerEvent<HTMLDivElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect();
    const size = bounds.width / seat.columns;
    const x = (event.clientX - bounds.left) / size;
    const y = (event.clientY - bounds.top) / size;

    return {
      x: Math.min(seat.columns, Math.max(0, x)),
      y: Math.min(seat.rows, Math.max(0, y)),
    };
  }

  function squareAt(event: PointerEvent<HTMLDivElement>): Square {
    const { x, y } = pointAt(event);
    return {
      column: Math.min(seat.columns - 1, Math.floor(x)),
      row: Math.min(seat.rows - 1, Math.floor(y)),
    };
  }

  function press(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    // On a board that is only looked at, a finger that comes down may be on
    // its way to scrolling the page. Its tap counts once it is lifted.
    if (!editing && event.pointerType === "touch") return;

    const square = squareAt(event);
    setPointer(square);
    if (armed || !editing) return;

    const { onSelect } = editing;
    pressing.current = true;
    // As with files on a computer, Shift, Ctrl or Cmd adds to what is picked.
    const adding = event.shiftKey || event.ctrlKey || event.metaKey;
    const hit = placed.find(({ area }) => contains(area, square));

    if (hit) {
      const had = selected.includes(hit.key);
      let keys = selected;
      if (adding) {
        keys = had
          ? selected.filter((key) => key !== hit.key)
          : [...selected, hit.key];
        onSelect(keys);
        // A squad taken out of the group is not dragged.
        if (had) return;
      } else if (!had) {
        keys = [hit.key];
        onSelect(keys);
      }

      // Keeps the drag going when the pointer leaves the board.
      event.currentTarget.setPointerCapture(event.pointerId);
      setDrag({
        keys,
        from: square,
        hit: hit.key,
        // Pressed in a group and let go where it was, the squad is picked alone.
        collapse: !adding && had && keys.length > 1,
      });
      return;
    }

    // A finger on empty ground scrolls the page, so a box is for a mouse or a pen.
    if (event.pointerType === "touch") return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointAt(event);
    setBox({ from: point, to: point, kept: adding ? selected : [] });
  }

  function track(event: PointerEvent<HTMLDivElement>) {
    // A finger that moves on a board that is only looked at is scrolling.
    if (!editing && event.pointerType === "touch") return;

    const square = squareAt(event);

    if (square.column !== pointer?.column || square.row !== pointer?.row) {
      setPointer(square);
    }
    if (box) setBox({ ...box, to: pointAt(event) });
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;

    const square = squareAt(event);

    if (!editing) {
      // A finger does not hover: the squad it tapped stays named until it
      // taps another, or the ground.
      if (event.pointerType === "touch") setPointer(square);
      return;
    }

    const { onMove, onPlace, onSelect } = editing;

    if (drag) {
      const moved = movedTo(square);

      if (moved.length > 0) {
        // As in the game, the whole group goes, or it all stays where it was.
        if (moved.every(({ free }) => free)) {
          onMove(drag.keys, shiftTo(square, drag.from));
        }
      } else if (drag.collapse) {
        onSelect([drag.hit]);
      }
    } else if (box) {
      // A press that drew no box is a click on empty ground, which lets go of
      // every squad, unless it was meant to add to them.
      if (boxed || box.kept.length > 0) onSelect(shown);
      else onSelect([]);
    } else if (armed) {
      const area = around(square, armed.unit, armed.turned);
      if (free(area)) onPlace(area);
    } else if (!placed.some(({ area }) => contains(area, square))) {
      onSelect([]);
    }

    pressing.current = false;
    setDrag(undefined);
    setBox(undefined);
    // A finger does not hover, so nothing should stay under it.
    if (event.pointerType !== "mouse") setPointer(undefined);
  }

  function leave(event: PointerEvent<HTMLDivElement>) {
    // A finger leaves as it is lifted, and its tap is still to be shown.
    if (!editing && event.pointerType === "touch") return;

    pressing.current = false;
    setDrag(undefined);
    setBox(undefined);
    setPointer(undefined);
  }

  return (
    <div
      onPointerDown={press}
      onPointerMove={track}
      onPointerUp={release}
      onPointerLeave={leave}
      onPointerCancel={leave}
      // On a Mac, Ctrl and a click opens the menu a right click does.
      onContextMenu={(event) => {
        if (event.ctrlKey) event.preventDefault();
      }}
      style={
        {
          "--columns": seat.columns,
          "--rows": seat.rows,
        } as CSSProperties
      }
      // Looked at, the two halves stand apart, with the page between them.
      className={`relative ${editing ? "bg-void " : ""}h-[calc(var(--cell)*var(--rows))] w-[calc(var(--cell)*var(--columns))] overflow-hidden select-none [--cell:max(0.625rem,round(down,min(calc(100cqw/var(--columns)),1.125rem),1px))] ${
        ghosts.length > 0 && !allFree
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
        <Ground
          key={flank.side}
          area={flank}
          side="enemy"
          label="Enemy flank"
        />
      ))}

      {!editing &&
        (["enemy", "yours"] as const).map((side) => {
          const { row, rows } = side === "yours" ? seat.field : seat.enemy;

          return (
            <div
              key={side}
              aria-hidden
              style={at({ column: 0, row, columns: seat.columns, rows })}
              className={`pointer-events-none absolute border ${TONES[side].edge}`}
            />
          );
        })}

      <Marks field={seat.enemy} towers={seat.enemyTowers} side="enemy" />
      <Marks field={seat.field} towers={seat.towers} side="yours" />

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
                className={`absolute overflow-hidden border-2 shadow-[0_0_0_1px_var(--color-void)] ${PLATE}`}
              >
                <Image
                  src={TOWERS[tower.kind].image}
                  alt={name}
                  width={256}
                  height={256}
                  sizes="2.25rem"
                  unoptimized={!editing}
                  draggable={false}
                  // The towers are thin in their pictures. A little larger,
                  // and from the top, where the two differ the most.
                  className="size-full origin-top scale-120 object-contain"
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
              <span
                key={block}
                className={`flex-1 border ${TONES[side].wall}`}
              />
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
              unoptimized={!editing}
              draggable={false}
              className="size-full object-cover"
            />
          </div>
        );
      })}

      {editing && ringed && ringedSide && reach && (
        <RangeRings
          // A squad that is picked next starts with rings of its own.
          key={ghost ? "ghost" : squadKey(ringed.area)}
          reach={reach}
          area={ringed.area}
          side={ringedSide}
          metres={editing.metres}
          rows={seat.rows}
          settled={ghosts.length === 0}
        />
      )}

      {placed.map(({ key, squad, unit, area }) => {
        const side = sideOf(seat, area);
        const { level = 1 } = squad;
        const dragged = drag?.keys.includes(key) && ghosts.length > 0;

        if (!editing) {
          const note = notes?.[key];
          const said = [
            nameOf(unit, squad, side),
            ...(note?.techs.map(({ name }) => name) ?? []),
            ...(note?.item ? [`item ${note.item.name}`] : []),
            `column ${area.column + 1}`,
            `row ${area.row + 1}`,
          ];

          return (
            // Nothing to press: the keyboard comes to a squad to hear what
            // it is, and to have it named as the pointer does.
            <div
              key={key}
              role="img"
              tabIndex={0}
              aria-label={said.join(", ")}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  setFocused(key);
                }
              }}
              onBlur={() => setFocused(undefined)}
              style={at(area)}
              className={`absolute z-10 overflow-hidden border shadow-[0_0_0_1px_var(--color-void)] outline-offset-2 outline-white focus-visible:z-30 focus-visible:outline-2 ${TONES[side].squad}`}
            >
              <SquadFace unit={unit} asIs />
              <LevelBadge level={level} />
            </div>
          );
        }

        const { onEdit, onSelect } = editing;

        return (
          <button
            key={key}
            type="button"
            aria-label={`${nameOf(unit, squad, side)}, column ${area.column + 1}, row ${area.row + 1}`}
            aria-pressed={shown.includes(key)}
            // From the keyboard, coming to a squad picks it. A press picks
            // for itself, and a squad already picked keeps its group.
            onFocus={() => {
              if (!pressing.current && !selected.includes(key)) onSelect([key]);
            }}
            // Pressed from the keyboard, which picked the squad by coming to
            // it. Tab would pick every squad on the way to the controls.
            onClick={(event) => {
              if (event.detail === 0) onEdit();
            }}
            style={at(area)}
            // A picked squad has a white ring a little way out from it, with
            // dark between the two and a light around it, so one picked or
            // ten stand out from the rest without anything over a portrait.
            className={`absolute z-10 touch-none overflow-hidden border shadow-[0_0_0_1px_var(--color-void)] outline-offset-0 aria-pressed:z-30 aria-pressed:shadow-[0_0_0_2px_var(--color-void),0_0_0.75rem_0.3rem_rgb(255_255_255/0.55)] aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-white ${TONES[side].squad} ${
              armed ? "pointer-events-none" : "cursor-grab"
            } ${dragged ? "opacity-30" : ""}`}
          >
            <SquadFace unit={unit} />
            <LevelBadge level={level} />
          </button>
        );
      })}

      {named && (
        <NameTag
          name={nameOf(named.unit, named.squad, sideOf(seat, named.area))}
          note={notes?.[named.key]}
          area={named.area}
          side={sideOf(seat, named.area)}
          columns={seat.columns}
        />
      )}

      {ghosts.map((ghost) => {
        const look = lookOf(ghost);

        return (
          <div
            key={squadKey(ghost.area)}
            style={at(ghost.area)}
            className={`pointer-events-none absolute z-40 overflow-hidden bg-ice outline-2 ${look.frame}`}
          >
            <div className={`absolute inset-0 ${look.face}`}>
              <SquadFace unit={ghost.unit} />
            </div>
            <div className={`absolute inset-0 ${look.wash}`} />
            <LevelBadge level={ghost.squad.level} />
          </div>
        );
      })}

      {boxed && (
        <div
          aria-hidden
          style={at(boxed)}
          className="pointer-events-none absolute z-40 border border-ice bg-ice/10"
        />
      )}
    </div>
  );
}
