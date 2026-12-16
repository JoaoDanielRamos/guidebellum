import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/site/json-ld";
import { UnitProfile } from "@/components/units/unit-profile";
import { getUnit, units } from "@/lib/game/units";
import { breadcrumbs } from "@/lib/site/site";

type Props = PageProps<"/units/[slug]">;

export function generateStaticParams() {
  return units.map((unit) => ({ slug: unit.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const unit = getUnit(slug);
  if (!unit) return {};

  return {
    title: `${unit.name}: Mechabellum Stats and Tech`,
    description: `${unit.name} in Mechabellum: ${unit.subname}. ${unit.description}`,
  };
}

// The slug is read inside Suspense so every unit link shares one prefetched
// shell and only the profile itself depends on the URL.
export default function UnitPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[52rem]" aria-busy="true" />}>
      <UnitProfileBySlug params={params} />
    </Suspense>
  );
}

async function UnitProfileBySlug({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const unit = getUnit(slug);
  if (!unit) notFound();

  return (
    <>
      <JsonLd
        data={breadcrumbs([
          { name: "Units", path: "" },
          { name: unit.name, path: `/units/${unit.slug}` },
        ])}
      />
      <UnitProfile unit={unit} />
    </>
  );
}
