import { useRef, useState, type PointerEvent } from "react";
import type { StageUnit } from "@/components/board/stage/squad-face";
import type { Squad } from "@/lib/board/layout";
import {
  contains,
  footprintOf,
  isFree,
  overlaps,
  shifted,
  type Shift,
} from "@/lib/board/placement";
import type { Area, Seat, Square } from "@/lib/board/types";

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

/** A squad with its unit and the squares it stands on. */
export type Placed = {
  key: string;
  squad: Squad;
  unit: StageUnit;
  area: Area;
};

/** A squad the pointer would set down, and whether it can stand there. */
export type Ghost = {
  unit: StageUnit;
  area: Area;
  free: boolean;
  squad: Pick<Squad, "unit" | "level" | "item">;
};

/** A unit in hand, with what its next squad is set down with. */
export type Armed = {
  unit: StageUnit;
  turned: boolean;
  level?: number;
  item?: string;
};

/** What the pointer does on a board that is edited. */
export type PointerEdits = {
  armed?: Armed;
  onPlace: (square: Square) => void;
  /** Moves the squads with these keys, all of them or none. */
  onMove: (keys: string[], by: Shift) => void;
  onSelect: (keys: string[]) => void;
};

type StagePointerOptions = {
  seat: Seat;
  squads: Squad[];
  placed: Placed[];
  unitsBySlug: Map<string, StageUnit>;
  /** The squares the buildings take. */
  blocked: Area[];
  /** The keys of the squads that are picked. */
  selected: string[];
  /** Nothing on a board that is only looked at. */
  editing?: PointerEdits;
};

/**
 * The pointer on the board: it sets down the unit in hand, picks a squad or
 * a box of them, and drags what is picked. A board that is only looked at has
 * the squad under it named, and nothing else.
 */
export function useStagePointer({
  seat,
  squads,
  placed,
  unitsBySlug,
  blocked,
  selected,
  editing,
}: StagePointerOptions) {
  const armed = editing?.armed;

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
  // Set while a press is going on, for a squad that gets the focus from it
  // to leave the picking to the press.
  const pressing = useRef(false);

  function free(area: Area): boolean {
    return isFree(
      seat,
      [...placed.map((other) => other.area), ...blocked],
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
            boxed && overlaps(boxed, area) ? key : [],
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
        // Pressed in a group and let go where it was, the squad is picked
        // alone.
        collapse: !adding && had && keys.length > 1,
      });
      return;
    }

    // A finger on empty ground scrolls the page, so a box is for a mouse or a
    // pen.
    if (event.pointerType === "touch") return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointAt(event);
    setBox({ from: point, to: point, kept: adding ? selected : [] });
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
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

  return {
    /** For the element the board is drawn in. */
    handlers: {
      onPointerDown: press,
      onPointerMove: follow,
      onPointerUp: release,
      onPointerLeave: leave,
      onPointerCancel: leave,
    },
    /** The square under the pointer, while it neither drags nor sets down. */
    resting:
      pointer && !drag && !box && ghosts.length === 0 ? pointer : undefined,
    ghosts,
    allFree,
    /** The box being drawn, once it is large enough to be one. */
    boxed,
    /**
     * The squads that show as picked: while a box is drawn, the ones in it too.
     */
    shown,
    isDragged: (key: string) => drag?.keys.includes(key) && ghosts.length > 0,
    isPressing: () => pressing.current,
  };
}
