import { Artwork } from "@/components/ui/artwork";

type UnitChip = {
  slug: string;
  name: string;
  /** The unit's square portrait, at the size it is drawn here. */
  chip: string;
  /** How many squads of the unit there are. */
  count: number;
  /** The highest level among them. */
  level: number;
};

/** A count or a level in the corner of a portrait. */
export const MARK = "absolute bg-void/85 px-1 font-display text-[0.6rem]";

/**
 * An army's units as a row of small squares: each unit once, with how many
 * squads of it there are and the highest level among them. One squad and the
 * first level are what a unit has anyway, and go unsaid.
 */
export function UnitChips({ units }: { units: UnitChip[] }) {
  return (
    <span className="flex gap-1">
      {units.map(({ slug, name, chip, count, level }) => (
        <span
          key={slug}
          title={level > 1 ? `${name}, level ${level}` : name}
          className="relative inline-block"
        >
          <Artwork
            src={chip}
            alt={name}
            width={72}
            height={72}
            unoptimized
            boxed
            className="size-9 border border-edge-bright/60 object-cover"
          />
          {count > 1 && (
            <span className={`${MARK} right-0 bottom-0 text-white`}>
              ×{count}
            </span>
          )}
          {level > 1 && (
            <span className={`${MARK} top-0 left-0 text-credit-soft`}>
              L{level}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
