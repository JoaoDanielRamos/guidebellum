import { SectionTab } from "@/components/section-tab";
import { UnitCard } from "@/components/unit-card";
import { units } from "@/lib/units";

// The first two rows on a wide screen.
const EAGER_CARDS = 12;

export default function HomePage() {
  return (
    <>
      <SectionTab as="h1">Units</SectionTab>

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {units.map((unit, index) => (
          <li key={unit.slug}>
            <UnitCard unit={unit} eager={index < EAGER_CARDS} />
          </li>
        ))}
      </ul>
    </>
  );
}
