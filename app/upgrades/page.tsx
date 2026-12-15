import type { Metadata } from "next";
import Link from "next/link";
import { Artwork } from "@/components/ui/artwork";
import {
  ReinforcementCard,
  ReinforcementCardTints,
} from "@/components/units/reinforcement-card";
import { ReinforcementList } from "@/components/units/reinforcement-list";
import {
  CATEGORIES,
  reinforcements,
  type Reinforcement,
} from "@/lib/game/reinforcements";
import { units, type Unit } from "@/lib/game/units";

export const metadata: Metadata = {
  title: "Mechabellum Powers and Upgrades",
  description:
    "Every Battlefield Power, upgrade and item a Mechabellum match can offer between rounds, with what it does and what it costs.",
};

function UnitHeading({ unit }: { unit: Unit }) {
  return (
    <h3 className="self-start">
      <Link
        href={`/units/${unit.slug}`}
        className="group flex items-center gap-2.5 text-xl text-text transition-colors hover:text-white"
      >
        <Artwork
          src={unit.thumbnail}
          boxed
          alt=""
          width={174}
          height={174}
          sizes="2.5rem"
          quality={90}
          className="size-10 border border-edge bg-void object-cover transition-colors group-hover:border-edge-bright"
        />
        {unit.name}
      </Link>
    </h3>
  );
}

function toEntry(reinforcement: Reinforcement, heading?: "h4") {
  return {
    id: reinforcement.id,
    category: reinforcement.category,
    tier: reinforcement.tier,
    card: <ReinforcementCard reinforcement={reinforcement} heading={heading} />,
  };
}

const sections = CATEGORIES.map((category) => {
  const listed = reinforcements.filter(
    (reinforcement) => reinforcement.category === category.id,
  );

  return {
    ...category,
    groups:
      category.id === "unit"
        ? // One group for each unit that has upgrades, in the unit order.
          units.flatMap((unit) => {
            const own = listed.filter(
              (reinforcement) => reinforcement.unit === unit.slug,
            );
            if (own.length === 0) return [];

            return {
              id: unit.slug,
              heading: <UnitHeading unit={unit} />,
              // The cheapest first. Cards of one price keep the game's order.
              entries: own
                .toSorted((a, b) => a.cost - b.cost)
                .map((reinforcement) => toEntry(reinforcement, "h4")),
            };
          })
        : [
            {
              id: category.id,
              entries: listed.map((reinforcement) => toEntry(reinforcement)),
            },
          ],
  };
});

export default function ReinforcementsPage() {
  return (
    <>
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Powers & Upgrades</h1>
      <p className="max-w-prose text-xl text-text">
        Between rounds the game offers both players the same reinforcements, and
        each picks one. These are all the cards that can come up in a 1v1 or 2v2
        match.
      </p>

      <ReinforcementCardTints />
      <ReinforcementList sections={sections} />
    </>
  );
}
