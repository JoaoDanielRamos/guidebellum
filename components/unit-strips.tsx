import type { CSSProperties, ReactNode } from "react";

/** A slice of unit art leans this way: a parallelogram. */
const SLANT = "[clip-path:polygon(34%_0,100%_0,66%_100%,0_100%)]";

type UnitStripsProps = {
  /** Where the row of slices stands, and whether it shows: `flex` or not. */
  className?: string;
  children: ReactNode;
};

/**
 * Slices of unit art, cut on the slant and packed edge to edge, each tucked
 * under the lean of the one before. They are as tall as what holds them, and
 * they are there for the eye alone.
 */
export function UnitStrips({ className = "", children }: UnitStripsProps) {
  return (
    <div aria-hidden="true" className={`pl-13 ${className}`}>
      {children}
    </div>
  );
}

type UnitStripProps = {
  /** The colour of the slice's edge, and whatever else is its own. */
  className?: string;
  style?: CSSProperties;
  /** The picture, which is to fill the slice. */
  children: ReactNode;
};

/** One slice. The outer shape is its bright edge, the inner one the picture. */
export function UnitStrip({ className = "", style, children }: UnitStripProps) {
  return (
    <div
      style={style}
      className={`relative -ml-13 h-full w-40 ${SLANT} ${className}`}
    >
      <div
        className={`absolute inset-x-0.5 inset-y-0 overflow-hidden ${SLANT}`}
      >
        {children}
      </div>
    </div>
  );
}
