import { JsonLd } from "@/components/site/json-ld";
import { UnitCard } from "@/components/units/unit-card";
import { UnitGrid } from "@/components/units/unit-grid";
import { tags, units } from "@/lib/game/units";
import { GAME } from "@/lib/site/links";
import { SITE_URL } from "@/lib/site/site";

// The first two rows on a wide screen.
const EAGER_CARDS = 12;

export default function HomePage() {
  return (
    <>
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Units</h1>

      {/* What the site is called and what it is about, for search results. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Guidebellum",
          url: SITE_URL,
          description: "The unofficial field manual for Mechabellum.",
          inLanguage: "en",
          about: { "@type": "VideoGame", name: "Mechabellum", url: GAME.site },
        }}
      />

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
