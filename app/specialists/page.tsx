import type { Metadata } from "next";
import { OpeningBuilder } from "@/components/opening-builder";
import {
  baseHp,
  lineups,
  specialists,
  type OpeningLineup,
  type OpeningPick,
} from "@/lib/openings";
import { STATS } from "@/lib/stats";
import { getUnit } from "@/lib/units";

export const metadata: Metadata = {
  title: "Mechabellum Specialists and Starting Lineups",
  description:
    "The specialists and starting lineups a Mechabellum match can open with, and the HP each one starts you on.",
};

/** The rows of a unit's panel that the tooltip of a squad has room for. */
const SQUAD_STATS = ["cost", "hp", "attack", "range", "target"];

/**
 * What a visitor finds picked: an opening from the middle of the range, so
 * that the picks around it go both ways. The second one is the teammate's in
 * a 2v2 match.
 */
const PICKS: OpeningPick[] = [
  { specialist: "fortified-specialist", lineup: "hound-mustang" },
  { specialist: "missile-specialist", lineup: "void-eye-sledgehammer" },
];

/** A lineup with what the page shows of each unit it deploys. */
function withUnits({
  id,
  hp,
  squads,
}: (typeof lineups)[number]): OpeningLineup {
  const listed = squads.flatMap(({ unit: slug, count }) => {
    const unit = getUnit(slug);
    if (!unit) return [];

    return {
      count,
      unit: {
        slug,
        name: unit.name,
        subname: unit.subname,
        thumbnail: unit.thumbnail,
        size: unit.stats.unitCount,
        stats: STATS.filter(({ key }) => SQUAD_STATS.includes(key)).map(
          ({ key, label, format }) => ({
            key,
            label,
            value: format(unit.stats),
          }),
        ),
      },
    };
  });

  return {
    id,
    hp,
    squads: listed,
    name: listed.map(({ unit, count }) => `${count} ${unit.name}`).join(", "),
  };
}

export default function SpecialistsPage() {
  return (
    <>
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Specialists</h1>
      <p className="max-w-[62ch] text-xl text-text">
        A match opens with a choice between starting options. Each one pairs a
        specialist with a lineup of five squads, and both move the HP you start
        on. Pick one of each to see that HP, and how far every other pick would
        move it.
      </p>

      <OpeningBuilder
        baseHp={baseHp}
        // Only what the page shows goes to the browser.
        specialists={specialists.map(
          ({ id, name, description, image, hp }) => ({
            id,
            name,
            description,
            image,
            hp,
          }),
        )}
        lineups={lineups.map(withUnits)}
        picks={PICKS}
      />
    </>
  );
}
