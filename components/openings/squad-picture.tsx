import Link from "next/link";
import { Artwork } from "@/components/ui/artwork";
import { Tooltip } from "@/components/ui/tooltip";
import type { LineupSquad } from "@/lib/game/openings";

const SIZES = {
  large: { box: "size-26", sizes: "6.5rem", mark: "pr-2 pl-2.5 text-base" },
  small: { box: "size-16", sizes: "4rem", mark: "pr-1.5 pl-2 text-xs" },
};

type SquadPictureProps = LineupSquad & {
  size?: keyof typeof SIZES;
  /** Makes the picture a link to the unit's page. */
  linked?: boolean;
};

/**
 * The squads of one unit in a starting lineup: the unit's picture once, with
 * the number of squads in its corner. The unit's name and numbers are in a
 * tooltip.
 */
export function SquadPicture({
  unit,
  count,
  size = "small",
  linked = false,
}: SquadPictureProps) {
  const { box, sizes, mark } = SIZES[size];

  const picture = (
    <>
      <Artwork
        src={unit.thumbnail}
        boxed
        alt=""
        width={174}
        height={174}
        sizes={sizes}
        quality={90}
        className={`${box} border border-edge bg-void object-cover transition-colors group-hover/tip:border-edge-bright group-has-focus-visible/tip:border-edge-bright`}
      />
      {/* A plate with its corner cut, as the marks on the unit cards are. */}
      <span
        aria-hidden="true"
        className={`absolute right-px bottom-px bg-void/90 pt-0.5 font-display leading-tight font-bold text-white [clip-path:polygon(0.4375rem_0,100%_0,100%_100%,0_100%,0_0.4375rem)] ${mark}`}
      >
        {count}×
      </span>
    </>
  );

  return (
    <Tooltip
      title={unit.name}
      content={
        <>
          <p>{unit.subname}</p>
          <p className="text-white">
            {count} {count === 1 ? "squad" : "squads"}, {unit.size}{" "}
            {unit.size === 1 ? "unit" : "units"}
            {count === 1 ? "" : " each"}
          </p>
          <dl className="mt-2 flex flex-col gap-0.5 border-t border-edge/60 pt-2">
            {unit.stats.map(({ key, label, value }) => (
              <div key={key} className="flex justify-between gap-6">
                <dt className="text-text-dim uppercase">{label}</dt>
                <dd className={key === "cost" ? "text-credit" : "text-ice"}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          {linked && (
            <p className="mt-2 text-text-dim">
              Click to open {unit.name}’s page
            </p>
          )}
        </>
      }
      // Where there is a link, it takes the focus and the tooltip shows with it.
      focusable={false}
      className="shrink-0"
    >
      {linked ? (
        <Link
          href={`/units/${unit.slug}`}
          aria-label={`${count} ${count === 1 ? "squad" : "squads"} of ${unit.name}`}
          className="relative block"
        >
          {picture}
        </Link>
      ) : (
        <span className="relative block">{picture}</span>
      )}
    </Tooltip>
  );
}
