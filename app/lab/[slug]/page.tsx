import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LabUnitPicker } from "@/components/lab/lab-unit-picker";
import { UnitLab } from "@/components/lab/unit-lab";
import { JsonLd } from "@/components/site/json-ld";
import { getUnitItems } from "@/lib/game/items";
import { getUnitSpecialists } from "@/lib/game/openings";
import {
  getArmyReinforcements,
  getUnitReinforcements,
} from "@/lib/game/reinforcements";
import { getTowerUpgrades } from "@/lib/game/tower-upgrades";
import { getUnit, levels, units } from "@/lib/game/units";
import { breadcrumbs } from "@/lib/site/site";

type Props = PageProps<"/lab/[slug]">;

export function generateStaticParams() {
  return units.map((unit) => ({ slug: unit.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const unit = getUnit(slug);
  if (!unit) return {};

  return {
    title: `${unit.name} Calculator: Mechabellum Unit Lab`,
    description: `A calculator for ${unit.name} in Mechabellum. Put levels, tech, reinforcements, items, a specialist and tower upgrades on it and see its stats and what it all costs.`,
  };
}

// The slug is read inside Suspense so every unit link shares one prefetched
// shell and only the lab itself depends on the URL.
export default function LabUnitPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[52rem]" aria-busy="true" />}>
      <LabBySlug params={params} />
    </Suspense>
  );
}

async function LabBySlug({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const unit = getUnit(slug);
  if (!unit) notFound();

  // A reinforcement that changes nothing the lab works out is left out: a
  // recruit at a higher level, faster experience, ATK gained during a battle.
  const reinforcements = [
    ...getUnitReinforcements(unit),
    ...getArmyReinforcements(unit),
  ].filter((reinforcement) => reinforcement.effects);

  return (
    <>
      {/* The header's lit tab and the unit's name below it are what people see. */}
      <h1 className="sr-only">Unit Lab: {unit.name}</h1>

      <JsonLd
        data={breadcrumbs([
          { name: "Unit Lab", path: "/lab" },
          { name: unit.name, path: `/lab/${unit.slug}` },
        ])}
      />

      <LabUnitPicker current={unit} />
      <UnitLab
        unit={unit}
        levels={levels}
        items={getUnitItems(unit)}
        reinforcements={reinforcements}
        towerUpgrades={getTowerUpgrades(unit)}
        specialists={getUnitSpecialists(unit)}
      />
    </>
  );
}
