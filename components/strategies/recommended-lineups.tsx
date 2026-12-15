import { HpChange } from "@/components/openings/hp-change";
import { Artwork } from "@/components/ui/artwork";
import type { YourPlanLineup } from "@/lib/board/boards";

/** The starting lineups a strategy recommends, each with its squads. */
export function RecommendedLineups({ lineups }: { lineups: YourPlanLineup[] }) {
  return (
    <ul className="flex flex-wrap gap-x-10 gap-y-4">
      {lineups.map(({ id, name, hp, squads }) => (
        <li key={id} className="flex flex-col gap-1.5">
          <span className="sr-only">{name}</span>
          <span aria-hidden="true" className="flex gap-1.5">
            {squads.map(({ unit, thumbnail, count }) => (
              <span key={unit} title={unit} className="relative">
                <Artwork
                  src={thumbnail}
                  alt=""
                  width={174}
                  height={174}
                  unoptimized
                  boxed
                  className="size-14 border border-edge object-cover"
                />
                <span className="absolute right-0 bottom-0 bg-void/85 px-1 font-display text-[0.55rem] text-white">
                  {count}×
                </span>
              </span>
            ))}
          </span>
          <HpChange value={hp} className="text-sm" />
        </li>
      ))}
    </ul>
  );
}
