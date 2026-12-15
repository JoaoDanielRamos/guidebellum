import type { ReactNode } from "react";
import { Artwork } from "@/components/ui/artwork";
import { frameStyles } from "@/components/ui/frame";
import type { Unit } from "@/lib/game/units";

/**
 * How much of the game's card art shows. Toward the bottom the art fades into
 * a plain dark, where the game writes the unit's name. By row 560 of its 724
 * the painting has all but gone on every unit.
 */
const CROPS = {
  /** The whole card, for when something is written over the dark part. */
  card: "aspect-[340/724]",
  /** The painting alone, for when nothing is. Its corner cut is 36 of 560. */
  painting: "aspect-[340/560] [--card-cut:6.43%]",
};

type UnitArtProps = {
  unit: Unit;
  crop?: keyof typeof CROPS;
  /** Describes the artwork. Leave it out where the unit is named beside it. */
  alt?: string;
  sizes: string;
  loading?: "eager" | "lazy";
  preload?: boolean;
  className?: string;
  children?: ReactNode;
};

/**
 * A unit's artwork in the game's card shape: a tall rectangle with the
 * top-left corner cut. Children are laid over the artwork.
 */
export function UnitArt({
  unit,
  crop = "card",
  alt = "",
  sizes,
  loading,
  preload,
  className = "",
  children,
}: UnitArtProps) {
  return (
    <div
      className={`${frameStyles({ shape: "card" })} ${CROPS[crop]} ${className}`}
    >
      {/* A band of light crosses the frame for as long as the artwork is on its way. */}
      <span className="absolute inset-px z-[-1] [clip-path:var(--shape)] transition-[filter] group-hover/card:brightness-110 has-data-pending:bg-linear-105 has-data-pending:from-transparent has-data-pending:from-35% has-data-pending:via-edge-bright/20 has-data-pending:to-transparent has-data-pending:to-65% has-data-pending:bg-size-[300%_100%] motion-safe:has-data-pending:animate-sweep">
        <Artwork
          src={unit.image}
          alt={alt}
          fill
          sizes={sizes}
          quality={90}
          loading={loading}
          preload={preload}
          className="object-cover object-top"
        />
      </span>
      {children}
    </div>
  );
}
