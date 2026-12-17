import { Artwork } from "@/components/ui/artwork";
import type { YourPlanLineup } from "@/lib/board/boards";

/**
 * The two units of a starting lineup, each with how many squads of it. They
 * share the room there is, up to their full size.
 */
export function LineupSquads({ squads }: Pick<YourPlanLineup, "squads">) {
  return (
    <span className="flex w-full max-w-25 gap-1.5">
      {squads.map(({ unit, thumbnail, count }) => (
        <span key={unit} className="relative block min-w-0 flex-1">
          <Artwork
            src={thumbnail}
            alt=""
            width={174}
            height={174}
            unoptimized
            boxed
            className="aspect-square w-full border border-edge bg-void object-cover"
          />
          <span
            aria-hidden
            className="absolute right-px bottom-px bg-void/90 px-1 font-display text-[0.6rem] leading-tight text-white"
          >
            {count}×
          </span>
        </span>
      ))}
    </span>
  );
}
