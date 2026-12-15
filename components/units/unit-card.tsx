import Link from "next/link";
import { Artwork } from "@/components/ui/artwork";
import { CostIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import { PatchMark } from "@/components/units/patch-mark";
import { UnitArt } from "@/components/units/unit-art";
import { getUnitPatch } from "@/lib/game/patch";
import type { Unit } from "@/lib/game/units";

// Up to this many techs fit on one row; more are split over two even rows.
const TECHS_PER_ROW = 5;

type UnitCardProps = {
  unit: Unit;
  /** Load the artwork immediately. Set it for cards visible without scrolling. */
  eager?: boolean;
};

export function UnitCard({ unit, eager = false }: UnitCardProps) {
  const techCount = unit.techs.length;
  const techColumns =
    techCount <= TECHS_PER_ROW ? techCount : Math.ceil(techCount / 2);
  const patched = getUnitPatch(unit);

  return (
    <UnitArt
      unit={unit}
      sizes="(min-width: 80rem) 12.5rem, (min-width: 64rem) 20vw, (min-width: 48rem) 25vw, (min-width: 40rem) 33vw, 50vw"
      loading={eager ? "eager" : "lazy"}
      className="group/card flex flex-col justify-end p-px before:transition-colors hover:z-10 hover:before:bg-edge-bright focus-within:before:bg-edge-bright"
    >
      {patched && <PatchMark {...patched} />}

      <div className="bg-linear-to-t from-void from-60% to-transparent px-1.5 pb-2 pt-12 text-center">
        {/* The link's ::after covers the whole card. The techs sit above it so each can be hovered on its own. */}
        <Link
          href={`/units/${unit.slug}`}
          className="block outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-sky"
        >
          <span className="block font-display text-[0.95rem] leading-tight whitespace-nowrap text-text">
            {unit.name}
          </span>
          <span className="mt-1.5 block text-[0.95rem] leading-tight text-text">
            {unit.subname}
          </span>
        </Link>

        <ul
          style={{
            gridTemplateColumns: `repeat(${techColumns}, minmax(0, 1.75rem))`,
          }}
          className="relative z-10 mt-2 grid justify-center gap-1"
        >
          {unit.techs.map((tech) => (
            <li key={tech.id}>
              <Tooltip
                title={tech.name}
                content={
                  <>
                    <p className="flex items-center gap-1 text-credit-soft">
                      <CostIcon className="size-4" />
                      {tech.cost}
                    </p>
                    <p className="mt-1">{tech.description}</p>
                  </>
                }
                placement="over"
                focusable={false}
                className="block border border-edge/70 bg-row-dim p-0.5 transition-colors hover:border-edge-bright"
              >
                <Artwork
                  src={tech.icon}
                  alt=""
                  width={128}
                  height={128}
                  className="aspect-square h-auto w-full"
                />
                <span className="sr-only">{tech.name}</span>
              </Tooltip>
            </li>
          ))}
        </ul>
      </div>
    </UnitArt>
  );
}
