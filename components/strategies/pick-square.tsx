import { Artwork } from "@/components/ui/artwork";
import { ICON_GROUND, type IconKind } from "@/components/ui/icon-ground";

/**
 * A Battlefield Power's drawing stands on the light the game puts behind it.
 */
export type PickArt = IconKind | "power";

/**
 * How a small picture sits in its square: its ground, the room around it, and
 * how it fills it.
 */
const ART: Record<PickArt, { tile: string; image: string }> = {
  tech: {
    tile: `${ICON_GROUND.tech.ground} p-0.5`,
    image: `size-full ${ICON_GROUND.tech.image}`,
  },
  item: {
    tile: `${ICON_GROUND.item.ground} p-0.5`,
    image: `size-full ${ICON_GROUND.item.image}`,
  },
  glyph: {
    tile: `${ICON_GROUND.glyph.ground} p-1`,
    image: `size-full ${ICON_GROUND.glyph.image}`,
  },
  picture: {
    tile: ICON_GROUND.picture.ground,
    image: `size-full ${ICON_GROUND.picture.image}`,
  },
  power: {
    tile: "grid place-items-center bg-[radial-gradient(circle,#2f5b9a,#0e1a33_75%)]",
    image: "size-4/5 object-contain",
  },
};

type PickSquareProps = {
  icon: string;
  art: PickArt;
  /**
   * Its name, for whoever cannot see the picture. Left out where the name
   * stands beside it.
   */
  label?: string;
  /** Set where many stand in a line, each named only as it is pointed at. */
  small?: boolean;
  /** The colour of its border, where it is not the usual one. */
  className?: string;
};

/**
 * Something a strategy takes, as a small square: a tech, an item, a card, a
 * building.
 */
export function PickSquare({
  icon,
  art,
  label,
  small = false,
  className = small ? "border-edge/70" : "border-edge",
}: PickSquareProps) {
  const { tile, image } = ART[art];

  return (
    <span
      title={label}
      className={`block shrink-0 border ${tile} ${
        small ? "size-7 p-0.5" : "size-11"
      } ${className}`}
    >
      <Artwork
        src={icon}
        alt={label ?? ""}
        width={128}
        height={128}
        unoptimized
        boxed
        className={image}
      />
    </span>
  );
}
