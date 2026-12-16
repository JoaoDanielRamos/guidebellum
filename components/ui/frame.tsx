import type { ReactNode } from "react";

/*
 * The game's angled panels. The outline and fill are drawn on pseudo-elements
 * behind the content rather than by clipping the element itself, so tooltips
 * and focus rings inside a frame are never cut off. A frame is raised while a
 * tooltip of its own is showing, or the frames after it would cover that.
 */
const BASE =
  "relative isolate has-[[data-tooltip]:is(:hover,:focus-within,[data-lingering])]:z-10 before:absolute before:inset-0 before:-z-10 before:[clip-path:var(--shape)] after:absolute after:inset-px after:-z-10 after:[clip-path:var(--shape)]";

const SHAPES = {
  /** Bottom-right corner cut. */
  panel:
    "[--shape:polygon(0_0,100%_0,100%_calc(100%_-_0.75rem),calc(100%_-_0.75rem)_100%,0_100%)]",
  /** Top-right corner cut. */
  tab: "[--shape:polygon(0_0,calc(100%_-_0.75rem)_0,100%_0.75rem,100%_100%,0_100%)]",
  /** Top-left and bottom-right corners cut. */
  button:
    "[--shape:polygon(0.5rem_0,100%_0,100%_calc(100%_-_0.5rem),calc(100%_-_0.5rem)_100%,0_100%,0_0.5rem)]",
  /**
   * Top-left corner cut, matching the 36px cut in the game's 340x724 card
   * art. Art cropped to another height sets `--card-cut` to those 36px as a
   * share of it, or the frame's cut would be flatter than the art's own.
   */
  card: "[--shape:polygon(10.6%_0,100%_0,100%_100%,0_100%,0_var(--card-cut,4.97%))]",
  /** The same corner cut on a small plate, for a mark that sits in that corner of a card. */
  mark: "[--shape:polygon(0.375rem_0,100%_0,100%_100%,0_100%,0_0.375rem)]",
};

const TONES = {
  panel: "before:bg-edge after:bg-void",
  raised: "before:bg-edge after:bg-panel",
  /** A panel picked out from the ones beside it. */
  lit: "before:bg-edge-bright after:bg-void",
  /** The one that is picked among panels to choose from. */
  picked: "before:bg-edge-bright after:bg-signal-deep",
  active:
    "before:bg-edge-bright after:bg-linear-to-b after:from-signal after:to-signal-deep",
  /** The lit plate in the enemy's red. */
  enemy:
    "before:bg-red-400 after:bg-linear-to-b after:from-red-800 after:to-red-950",
  /** A dark plate edged in red, for what cannot be undone. */
  danger: "before:bg-red-400 after:bg-void",
  /** The orange of the Verified badge, glowing faintly on a dark plate. */
  verified:
    "before:bg-credit after:bg-void after:bg-linear-to-b after:from-credit/28 after:to-credit/12",
};

type FrameStyle = {
  shape?: keyof typeof SHAPES;
  tone?: keyof typeof TONES;
};

export function frameStyles({
  shape = "panel",
  tone = "panel",
}: FrameStyle = {}) {
  return `${BASE} ${SHAPES[shape]} ${TONES[tone]}`;
}

type FrameProps = FrameStyle & {
  className?: string;
  children: ReactNode;
};

export function Frame({ shape, tone, className = "", children }: FrameProps) {
  return (
    <div className={`${frameStyles({ shape, tone })} ${className}`}>
      {children}
    </div>
  );
}
