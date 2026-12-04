import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LineupList } from "@/components/lineup-list";
import { SectionTab } from "@/components/section-tab";
import { SpecialistCard } from "@/components/specialist-card";
import { baseHp, lineups, specialists, type Lineup } from "@/lib/openings";
import { getUnit } from "@/lib/units";

export const metadata: Metadata = {
  title: "Mechabellum Specialists and Starting Lineups",
  description:
    "The specialists and starting lineups a Mechabellum match can open with, and the HP each one starts you on.",
};

// The first row on a wide screen.
const EAGER_CARDS = 6;

/** A lineup's squads: a portrait for each one and the units by name. */
function Squads({ squads }: Pick<Lineup, "squads">) {
  const listed = squads.flatMap(({ unit: slug, count }) => {
    const unit = getUnit(slug);
    return unit ? { unit, count } : [];
  });

  return (
    <>
      <div className="flex gap-3">
        {listed.map(({ unit, count }) => (
          <div key={unit.slug} className="flex gap-1">
            {Array.from({ length: count }, (_, index) => (
              <Image
                key={index}
                src={unit.thumbnail}
                alt=""
                width={174}
                height={174}
                sizes="3rem"
                quality={90}
                className="size-11 border border-edge bg-void object-cover"
              />
            ))}
          </div>
        ))}
      </div>
      <p className="text-xl text-text">
        {listed.map(({ unit, count }, index) => (
          <span key={unit.slug}>
            {index > 0 && ", "}
            {count}{" "}
            <Link
              href={`/units/${unit.slug}`}
              className="text-white underline-offset-4 hover:underline"
            >
              {unit.name}
            </Link>
          </span>
        ))}
      </p>
    </>
  );
}

export default function SpecialistsPage() {
  return (
    <>
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Specialists</h1>
      <p className="max-w-prose text-xl text-text">
        A match opens with a choice between starting options. Each one pairs a
        specialist with a lineup of five squads, and both move the HP you start
        on up or down.
      </p>

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {specialists.map((specialist, index) => (
          <li key={specialist.id}>
            <SpecialistCard
              specialist={specialist}
              eager={index < EAGER_CARDS}
            />
          </li>
        ))}
      </ul>

      <section aria-label="Starting Lineups" className="mt-10">
        <SectionTab>Starting Lineups</SectionTab>
        <p className="mt-5 max-w-prose text-xl text-text">
          A 1v1 match starts from {baseHp["1v1"]} HP and a 2v2 match from{" "}
          {baseHp["2v2"]} for each player. The specialist and the lineup each
          add to that or take from it.
        </p>

        <LineupList
          baseHp={baseHp}
          specialists={specialists.map(({ id, name, hp }) => ({
            id,
            name,
            hp,
          }))}
          lineups={lineups.map(({ id, hp, squads }) => ({
            id,
            hp,
            squads: <Squads squads={squads} />,
          }))}
        />
      </section>
    </>
  );
}
