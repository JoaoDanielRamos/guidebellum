import { SectionTab } from "@/components/section-tab";
import { UnitCard } from "@/components/unit-card";
import { UnitGrid } from "@/components/unit-grid";
import { tags, units } from "@/lib/units";

// The first two rows on a wide screen.
const EAGER_CARDS = 12;

export default function HomePage() {
  return (
    <>
      <SectionTab as="h1">Units</SectionTab>

      <UnitGrid
        tags={tags}
        units={units.map((unit, index) => ({
          slug: unit.slug,
          tags: unit.tags.map((tag) => tag.id),
          stats: unit.stats,
          card: <UnitCard unit={unit} eager={index < EAGER_CARDS} />,
        }))}
      />
    </>
  );
}
