import Link from "next/link";
import { Artwork } from "@/components/ui/artwork";
import { Frame, frameStyles } from "@/components/ui/frame";
import { ChevronDownIcon } from "@/components/ui/icons";
import { units, type Unit } from "@/lib/game/units";

function UnitLinks({ current }: { current?: Unit }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-x-3 gap-y-4">
      {units.map((unit) => (
        <li key={unit.slug}>
          <Link
            href={`/lab/${unit.slug}`}
            aria-current={unit === current ? "page" : undefined}
            className="group/unit flex flex-col items-center gap-1.5 text-center"
          >
            <Artwork
              src={unit.thumbnail}
              boxed
              alt=""
              width={174}
              height={174}
              sizes="5rem"
              quality={90}
              className="aspect-square h-auto w-full border border-edge bg-void object-cover transition-colors group-hover/unit:border-edge-bright group-aria-[current]/unit:border-edge-bright group-aria-[current]/unit:outline-2 group-aria-[current]/unit:outline-edge-bright"
            />
            <span className="text-base leading-tight text-text group-aria-[current]/unit:text-white">
              {unit.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The units to open in the lab. With a unit open, the list folds away behind
 * that unit's name.
 */
export function LabUnitPicker({ current }: { current?: Unit }) {
  if (!current) {
    return (
      <Frame className="p-4 pb-6">
        <UnitLinks />
      </Frame>
    );
  }

  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 bg-void/80 p-2 [&::-webkit-details-marker]:hidden">
        <Artwork
          src={current.thumbnail}
          boxed
          alt=""
          width={174}
          height={174}
          sizes="3.5rem"
          quality={90}
          preload
          className="size-14 border border-edge object-cover"
        />
        <span className="font-display text-2xl text-ice">{current.name}</span>
        <span className="hidden text-xl text-text md:inline">
          {current.subname}
        </span>
        <span
          className={`${frameStyles({ shape: "button", tone: "raised" })} ml-auto flex items-center gap-2 px-5 py-2 font-display text-sm uppercase text-ice`}
        >
          Change unit
          <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </span>
      </summary>

      <Frame className="mt-2 p-4 pb-6">
        <UnitLinks current={current} />
      </Frame>
    </details>
  );
}
