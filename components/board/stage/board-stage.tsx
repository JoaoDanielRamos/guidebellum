"use client";

import { useState, type CSSProperties } from "react";
import { NO_ROOM, SIDE_LOOK } from "@/components/board/board-look";
import { NameTag, type SquadNote } from "@/components/board/stage/name-tag";
import { RangeRings } from "@/components/board/stage/range-rings";
import {
  itemOf,
  ItemMark,
  LevelBadge,
  nameOf,
  SquadFace,
  type StageUnit,
} from "@/components/board/stage/squad-face";
import { at, LARGEST_SQUARE } from "@/components/board/stage/stage-area";
import { StageBuildings } from "@/components/board/stage/stage-buildings";
import { StageGround } from "@/components/board/stage/stage-ground";
import { StageWall } from "@/components/board/stage/stage-wall";
import {
  useStagePointer,
  type Ghost,
  type PointerEdits,
} from "@/components/board/stage/use-stage-pointer";
import { SIDES, type Side, type Squad } from "@/lib/board/layout";
import {
  contains,
  footprintOf,
  overlaps,
  roomAbove,
  sideOf,
  squadKey,
  type Standing,
} from "@/lib/board/placement";
import type { Reach } from "@/lib/board/reach";
import type { Area, Building, Seat } from "@/lib/board/types";
import { WALL, type Wall, type WallSpot } from "@/lib/board/walls";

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
    wash: NO_ROOM,
  },
  held: {
    frame: "outline-yellow-300",
    face: "brightness-50 grayscale",
    wash: "",
  },
};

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

type Edited = Shown &
  PointerEdits & {
    readOnly?: false;
    /** How many metres one side of a square is. */
    metres: number;
    /** The keys of the squads that are picked. */
    selected: string[];
    /** How far a squad reaches on a side of the board. Nothing for a melee unit. */
    reachOf: (
      squad: Pick<Squad, "unit" | "level" | "item">,
      side: Side,
    ) => Reach | undefined;
    /** Goes to the controls of the squad that is picked. */
    onEdit: () => void;
    /** Each player's wall, which is changed on the board itself. */
    walls: Record<Side, Wall>;
    /** The building a wall is. */
    wall: Building;
    /** Stands a wall on a spot, or takes it down where none is given. */
    onWall: (side: Side, spot?: WallSpot) => void;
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

  // On a board that is only looked at, the squad the keyboard has come to.
  const [focused, setFocused] = useState<string>();
  const placed = squads.flatMap((squad) => {
    const unit = unitsBySlug.get(squad.unit);
    if (!unit) return [];

    const area: Area = { ...squad, ...footprintOf(unit, squad.turned) };
    return { key: squadKey(squad), squad, unit, area };
  });

  // The walls to change on the board itself. A squad can stand where a wall
  // was, and then that is all there is.
  const walls = editing
    ? SIDES.flatMap((side) => {
        const wall = editing.walls[side];
        const isTaken =
          !wall.isUp &&
          placed.some(({ area }) => overlaps(area, wall.spot.area));

        return isTaken ? [] : [{ side, wall }];
      })
    : [];
  // What stands on the board besides the squads, which an item's tab keeps off.
  const standing = [
    ...buildings.map(({ area }) => area),
    ...seat.towers,
    ...seat.enemyTowers,
    ...walls.map(({ wall }) => wall.spot.area),
  ];
  const taken = [...placed.map(({ area }) => area), ...standing];

  const {
    handlers,
    resting,
    ghosts,
    allFree,
    boxed,
    shown,
    isDragged,
    isPressing,
  } = useStagePointer({
    seat,
    squads,
    placed,
    unitsBySlug,
    blocked: buildings.map(({ area }) => area),
    selected,
    editing,
  });

  // One squad picked shows its range and is named at the top of the screen.
  const picked =
    selected.length === 1
      ? placed.find(({ key }) => key === selected[0])
      : undefined;
  // The squad the pointer rests on is named beside it, unless it is the one
  // named at the top of the screen already.
  const hovered =
    resting &&
    placed.find(
      ({ key, area }) => key !== picked?.key && contains(area, resting),
    );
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

  // What the squads in hand stand among: the ones being moved leave their
  // ground to them.
  const around = [
    ...placed.filter(({ key }) => !isDragged(key)).map(({ area }) => area),
    ...ghosts.map(({ area }) => area),
    ...standing,
  ];

  function lookOf({ free, area }: Ghost) {
    if (!free) return GHOSTS.blocked;
    return allFree ? GHOSTS[sideOf(seat, area)] : GHOSTS.held;
  }

  return (
    <div
      {...handlers}
      // On a Mac, Ctrl and a click opens the menu a right click does.
      onContextMenu={(event) => {
        if (event.ctrlKey) event.preventDefault();
      }}
      style={
        {
          "--columns": seat.columns,
          "--rows": seat.rows,
          "--largest": `${LARGEST_SQUARE}rem`,
        } as CSSProperties
      }
      // A square is as large as the room allows, less the line around the board,
      // in steps a screen draws sharply: half a pixel on one with two dots to
      // the pixel, and a whole one on the rest. With 72 squares abreast, that
      // half is up to 36 pixels more board.
      //
      // Looked at, the two halves stand apart, with the page between them.
      className={`relative ${editing ? "bg-void " : ""}h-[calc(var(--cell)*var(--rows))] w-[calc(var(--cell)*var(--columns))] overflow-hidden select-none [--cell:max(0.625rem,round(down,min(calc((100cqw_-_2px)/var(--columns)),var(--largest)),var(--step)))] [--step:1px] [@media(min-resolution:2dppx)]:[--step:0.5px] ${
        ghosts.length > 0 && !allFree
          ? "cursor-not-allowed"
          : armed
            ? "cursor-crosshair"
            : ""
      }`}
    >
      <StageGround seat={seat} readOnly={!editing} />
      <StageBuildings
        seat={seat}
        buildings={
          editing
            ? buildings.filter(({ building }) => building.id !== WALL)
            : buildings
        }
        readOnly={!editing}
      />
      {editing &&
        walls.map(({ side, wall }) => (
          <StageWall
            key={side}
            wall={wall}
            side={side}
            pieces={editing.wall.blocks}
            columns={seat.columns}
            inert={armed !== undefined}
            onChange={(spot) => editing.onWall(side, spot)}
          />
        ))}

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
              className={`absolute z-10 border shadow-[0_0_0_1px_var(--color-void)] outline-offset-2 outline-white focus-visible:z-30 focus-visible:outline-2 ${SIDE_LOOK[side].squad.page}`}
            >
              <SquadFace unit={unit} asIs />
              <ItemMark
                icon={itemOf(unit, squad)?.icon}
                tucked={!roomAbove(area, taken)}
              />
              <LevelBadge level={level} />
            </div>
          );
        }

        const { onEdit, onSelect } = editing;
        const item = itemOf(unit, squad);

        return (
          <button
            key={key}
            type="button"
            aria-label={`${nameOf(unit, squad, side)}${item ? `, item ${item.name}` : ""}, column ${area.column + 1}, row ${area.row + 1}`}
            aria-pressed={shown.includes(key)}
            // From the keyboard, coming to a squad picks it. A press picks
            // for itself, and a squad already picked keeps its group.
            onFocus={() => {
              if (!isPressing() && !selected.includes(key)) onSelect([key]);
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
            className={`absolute z-10 touch-none border shadow-[0_0_0_1px_var(--color-void)] outline-offset-0 aria-pressed:z-30 aria-pressed:shadow-[0_0_0_2px_var(--color-void),0_0_0.75rem_0.3rem_rgb(255_255_255/0.55)] aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-white ${SIDE_LOOK[side].squad.page} ${
              armed ? "pointer-events-none" : "cursor-grab"
            } ${isDragged(key) ? "opacity-30" : ""}`}
          >
            <SquadFace unit={unit} />
            <ItemMark icon={item?.icon} tucked={!roomAbove(area, taken)} />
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
            className={`pointer-events-none absolute z-40 bg-ice outline-2 ${look.frame}`}
          >
            <div className={`absolute inset-0 ${look.face}`}>
              <SquadFace unit={ghost.unit} />
            </div>
            <div className={`absolute inset-0 ${look.wash}`} />
            <ItemMark
              icon={itemOf(ghost.unit, ghost.squad)?.icon}
              tucked={!roomAbove(ghost.area, around)}
            />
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
