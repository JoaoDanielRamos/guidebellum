import { Artwork } from "@/components/ui/artwork";
import type { Unit } from "@/lib/game/units";

type FormationProps = {
  count: number;
  formation: Unit["formation"];
};

/** Squad size with the deployment layout the game shows under the stats. */
export function Formation({ count, formation }: FormationProps) {
  const { columns, rows } = formation.footprint;

  return (
    <div>
      <p className="flex max-w-64 items-baseline justify-between bg-panel px-4 py-1 text-2xl font-semibold uppercase text-sky">
        <span>Units</span>
        <span>{count}</span>
      </p>
      <figure className="mt-2">
        <Artwork
          src={formation.image}
          alt=""
          width={formation.width}
          height={formation.height}
          className="h-auto max-w-full"
        />
        <figcaption className="mt-2 text-xl text-ice">
          {columns}×{rows} squares
        </figcaption>
      </figure>
    </div>
  );
}
