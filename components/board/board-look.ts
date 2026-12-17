import type { Side } from "@/lib/board/layout";
import { halfOf } from "@/lib/board/placement";
import type { Area, Seat, Tower } from "@/lib/board/types";

/*
 * How a board looks, for the page and for the pictures of it alike.
 *
 * The page is drawn with the site's classes. A picture is drawn by a library
 * that reads no classes and knows none of the site's colours, so what both
 * draw is written here for each, side by side: `page` and `picture`. Change
 * the two together, and give the pictures a new number where they look
 * different for it. See `LOOK` and `THUMB_LOOK` in `lib/board/preview.ts`.
 */

/**
 * The site's colours, written out for a picture. `VOID` is in
 * `lib/site/site.ts`.
 */
export const ICE = "#9fb3f2";
export const SKY = "#a8c8fd";

/**
 * A tile of a side in a picture: its frame, and what is under and over its
 * image.
 */
type PictureTile = { border: string; fill: string; wash: string };

type SideLook = {
  /** A field or a flank, and the lines of its grid. */
  ground: { page: string; picture: { fill: string; line: string } };
  /** The light around a tower. */
  glow: { page: string; picture: string };
  building: { page: string; picture: PictureTile };
  /** A building of several pieces: one of them. */
  wall: { page: string; picture: string };
  squad: { page: string; picture: PictureTile };
  /** What the game paints on a field. */
  mark: { page: string; picture: string };
  /** The name of a field, between the two. */
  fieldName: { page: string; picture: { color: string; opacity: number } };
};

/**
 * Blue is the player's and red is the enemy's. What is built has a white frame,
 * which no squad has. A tower has a plate of its own, `TOWER`, and a faint
 * light in its side's colour around it.
 */
export const SIDE_LOOK: Record<Side, SideLook> = {
  yours: {
    ground: {
      page: "bg-(--ground) [--ground:color-mix(in_srgb,var(--color-panel)_70%,var(--color-void))] [--line:rgb(77_92_128/0.45)]",
      picture: { fill: "#131a2e", line: "rgba(77,92,128,0.45)" },
    },
    glow: {
      page: "bg-[radial-gradient(closest-side,rgb(168_200_253/0.3),transparent)]",
      picture:
        "radial-gradient(closest-side, rgba(168,200,253,0.3), transparent)",
    },
    building: {
      page: "border-white bg-ice",
      picture: { border: "#ffffff", fill: ICE, wash: "transparent" },
    },
    wall: {
      page: "border-void bg-linear-to-b from-white to-edge-bright",
      picture: "linear-gradient(to bottom, #ffffff, #88b0ec)",
    },
    squad: {
      page: "border-sky bg-ice",
      picture: { border: SKY, fill: ICE, wash: "transparent" },
    },
    mark: { page: "text-edge-bright/60", picture: "rgba(136,176,236,0.6)" },
    fieldName: { page: "text-ice/80", picture: { color: ICE, opacity: 0.85 } },
  },
  enemy: {
    ground: {
      page: "bg-(--ground) [--ground:color-mix(in_srgb,var(--color-red-500)_10%,var(--color-void))] [--line:rgb(248_113_113/0.16)]",
      picture: { fill: "#231017", line: "rgba(248,113,113,0.16)" },
    },
    glow: {
      page: "bg-[radial-gradient(closest-side,rgb(248_113_113/0.3),transparent)]",
      picture:
        "radial-gradient(closest-side, rgba(248,113,113,0.3), transparent)",
    },
    building: {
      page: "border-red-100 bg-red-200 after:absolute after:inset-0 after:bg-red-500/25",
      picture: {
        border: "#ffe2e2",
        fill: "#ffc9c9",
        wash: "rgba(251,44,54,0.25)",
      },
    },
    wall: {
      page: "border-void bg-linear-to-b from-red-200 to-red-500",
      picture: "linear-gradient(to bottom, #ffc9c9, #fb2c36)",
    },
    // The wash goes over the portrait, so a squad of one shows its side too.
    squad: {
      page: "border-red-500 bg-red-200 after:absolute after:inset-0 after:bg-red-500/25",
      picture: {
        border: "#fb2c36",
        fill: "#ffc9c9",
        wash: "rgba(251,44,54,0.25)",
      },
    },
    mark: { page: "text-red-400/55", picture: "rgba(248,113,113,0.55)" },
    fieldName: {
      page: "text-red-300/80",
      picture: { color: "#ffa2a2", opacity: 0.85 },
    },
  },
};

/**
 * Whose a wall or an army's list is, in the words and the colour it begins with.
 */
export const SIDE_HEADING: Record<Side, { label: string; tone: string }> = {
  yours: { label: "Yours", tone: "text-white" },
  enemy: { label: "Enemy", tone: "text-red-300" },
};

/*
 * What the page alone has in a side's colour. How the planner's controls show a
 * side is beside each control: `PICKED` in `planner/board-option.tsx`,
 * `planner/your-plan.tsx`, `planner/board-walls.tsx` and `planner/board-pill.tsx`.
 */

/** The light around a side's half of a strategy's board. */
export const HALO: Record<Side, string> = {
  yours: "shadow-[0_0_4rem_rgb(56_105_177/0.3)]",
  enemy: "shadow-[0_0_4rem_rgb(251_44_54/0.14)]",
};

/**
 * What is written over the board in a side's colour: a squad's name, and the
 * metres it reaches.
 */
export const SIDE_LABEL: Record<Side, string> = {
  yours: "border-sky/70 text-sky",
  enemy: "border-red-400/70 text-red-200",
};

/** The circle of a squad's reach. */
export const RING: Record<Side, string> = {
  yours: "border-sky/80 bg-sky/5",
  enemy: "border-red-400/80 bg-red-400/5",
};

/** The stripes over a squad that cannot stand where it is held. */
export const NO_ROOM =
  "bg-[repeating-linear-gradient(135deg,rgb(253_224_71/0.95)_0_0.25rem,rgb(10_10_10/0.85)_0.25rem_0.5rem)]";

/** The name of a flank, written across it. */
export const FLANK_NAME: Record<Side, { name: string; tone: string }> = {
  yours: { name: "Your flank", tone: "text-text-dim/80" },
  enemy: { name: "Enemy flank", tone: "text-red-300/75" },
};

/** The edge around each half of a board that is only looked at. */
export const HALF_EDGE: Record<Side, string> = {
  yours: "border-edge-bright/55",
  enemy: "border-[rgb(248_113_113/0.5)]",
};

/* What a picture alone has in a side's colour. */

/** The lines a picture with no marks has every five squares. */
export const FIFTH_LINE: Record<Side, string> = {
  yours: "rgba(136,176,236,0.4)",
  enemy: "rgba(248,113,113,0.3)",
};

/**
 * The teammate's side, which lies beside a board narrower than the small
 * picture: ground and lines at about half the strength of the board's own.
 */
export const ALLY_GROUND: Record<Side, { ground: string; line: string }> = {
  yours: { ground: "rgba(23,32,58,0.32)", line: "rgba(77,92,128,0.2)" },
  enemy: { ground: "rgba(251,44,54,0.045)", line: "rgba(248,113,113,0.07)" },
};

/** What a picture writes of a side beside its units. */
export const ROSTER_TEXT: Record<Side, string> = {
  yours: SKY,
  enemy: SIDE_LOOK.enemy.fieldName.picture.color,
};

/**
 * A tower's plate: gold on both sides, a colour neither side has, so the four
 * are found at a glance. The light around it says whose it is.
 */
export const TOWER = {
  plate: {
    page: "border-white bg-[radial-gradient(circle_at_50%_40%,#ffd27a,var(--color-credit))]",
    picture: {
      border: "#ffffff",
      backgroundImage: "radial-gradient(circle at 50% 40%, #ffd27a, #fd8b20)",
    },
  },
  // The towers are thin in their pictures. A little larger, and from the top,
  // where the two differ the most.
  image: { page: "origin-top scale-120", picture: { zoom: 1.2 } },
  /** How many squares the light around it reaches past it. */
  glow: 1.5,
};

/** Where the picture of a tower is. */
export function towerImage(kind: Tower["kind"]): string {
  return `/site/${kind}.png`;
}

/** The light around a tower, as the block it fills. */
export function glowOf({ column, row, columns, rows }: Area): Area {
  return {
    column: column - TOWER.glow,
    row: row - TOWER.glow,
    columns: columns + TOWER.glow * 2,
    rows: rows + TOWER.glow * 2,
  };
}

/** Half the side of the room the H between the towers has, in squares. */
const PAD = 3;

/** How large the H between the towers is, in squares. */
export const PAD_LETTER = 3.5;

/** The two arrowheads ahead of the H, in a drawing 30 by 35 that points up. */
export const ARROWS = {
  columns: 3,
  rows: 3.5,
  width: 30,
  height: 35,
  stroke: 3,
  lines: ["3,15 15,3 27,15", "3,32 15,20 27,32"],
};

/** Where the marks of one field are, each as the block it fills. */
export type Marks = {
  side: Side;
  /** The line down the middle. It has no width of its own. */
  line: Area;
  arrows: Area;
  /** Whether the arrowheads point down the board. */
  down: boolean;
  /** The room the H stands in the middle of. */
  pad: Area;
};

/**
 * What the game paints on the fields to find their middle by: the H of the
 * landing pad between the two towers, and a line down the middle with
 * arrowheads towards the other side.
 */
export function marksOf(seat: Seat): Marks[] {
  return (["enemy", "yours"] as const).flatMap((side) => {
    const {
      field,
      towers: [left, right],
    } = halfOf(seat, side);
    if (!left || !right) return [];

    // The middle the game marks is the one between the towers, which a field
    // cut short on one side does not share.
    const middle = (left.column + right.column + right.columns) / 2;
    const row = left.row + left.rows / 2;
    // Towards the other side: up the board for the player, down it for the
    // enemy.
    const down = side === "enemy";

    return {
      side,
      line: { column: middle, row: field.row, columns: 0, rows: field.rows },
      arrows: {
        column: middle - ARROWS.columns / 2,
        row: down ? row + PAD + 2 : row - PAD - 2 - ARROWS.rows,
        columns: ARROWS.columns,
        rows: ARROWS.rows,
      },
      down,
      pad: {
        column: middle - PAD,
        row: row - PAD,
        columns: PAD * 2,
        rows: PAD * 2,
      },
    };
  });
}

/** The strip of ground between the two fields, as wide as they are. */
export function betweenFields({ field, enemy }: Seat): Area {
  const row = enemy.row + enemy.rows;

  return { ...field, row, rows: field.row - row };
}
