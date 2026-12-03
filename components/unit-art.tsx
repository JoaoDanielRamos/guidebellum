import Image from "next/image";
import type { ReactNode } from "react";
import { frameStyles } from "@/components/frame";
import type { Unit } from "@/lib/units";

type UnitArtProps = {
  unit: Unit;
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
  alt = "",
  sizes,
  loading,
  preload,
  className = "",
  children,
}: UnitArtProps) {
  return (
    <div
      className={`${frameStyles({ shape: "card" })} aspect-[340/724] ${className}`}
    >
      <span className="absolute inset-px z-[-1] [clip-path:var(--shape)] transition-[filter] group-hover/card:brightness-110">
        <Image
          src={unit.image}
          alt={alt}
          fill
          sizes={sizes}
          quality={90}
          loading={loading}
          preload={preload}
          className="object-cover"
        />
      </span>
      {children}
    </div>
  );
}
