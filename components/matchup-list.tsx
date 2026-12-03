import Image from "next/image";
import Link from "next/link";
import { Frame } from "@/components/frame";
import type { Unit } from "@/lib/units";

const TONES = {
  strong: "text-sky",
  weak: "text-credit-soft",
};

type MatchupListProps = {
  title: string;
  tone: keyof typeof TONES;
  units: Unit[];
};

export function MatchupList({ title, tone, units }: MatchupListProps) {
  return (
    <Frame className="p-4 pb-5">
      <h2 className={`font-display text-lg ${TONES[tone]}`}>{title}</h2>

      {units.length === 0 ? (
        <p className="mt-3 text-text-dim">No units listed yet.</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-3">
          {units.map((unit) => (
            <li key={unit.slug}>
              <Link
                href={`/units/${unit.slug}`}
                className="group flex w-20 flex-col items-center gap-1.5 text-center"
              >
                <Image
                  src={unit.thumbnail}
                  alt=""
                  width={174}
                  height={174}
                  sizes="5rem"
                  quality={90}
                  className="aspect-square h-auto w-full border border-edge bg-void object-cover transition-colors group-hover:border-edge-bright"
                />
                <span className="text-base leading-tight text-text">
                  {unit.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Frame>
  );
}
