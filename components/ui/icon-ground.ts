/**
 * The ground each kind of icon stands on, as the game has it, and how the icon
 * fills it. The room around the icon goes by the size of the square, so it is
 * with whoever draws one.
 */
export const ICON_GROUND = {
  /** A tech icon on the game's steel square. */
  tech: { ground: "bg-steel", image: "object-contain" },
  /** An item, drawn with a ground of its own. */
  item: { ground: "bg-row", image: "object-contain" },
  /** A drawing on a clear background. */
  glyph: {
    ground: "bg-linear-to-b from-signal to-signal-deep",
    image: "object-contain",
  },
  /** A picture that fills its square. */
  picture: { ground: "bg-row-dim", image: "object-cover" },
};

export type IconKind = keyof typeof ICON_GROUND;
