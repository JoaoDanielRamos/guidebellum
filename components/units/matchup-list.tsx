import Link from "next/link";
import { Artwork } from "@/components/ui/artwork";
import { Fold } from "@/components/ui/fold";
import { Frame } from "@/components/ui/frame";
import { CostIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import type { TechMatchup, Unit } from "@/lib/game/units";

// A box shows this many of its tech matchups, two rows of two on a wide
// screen, and folds the rest away.
const TECH_ROWS = 4;

const TONES = {
  strong: { title: "text-sky", withTech: "With a tech of its own" },
  weak: { title: "text-credit-soft", withTech: "When they have the tech" },
};

type MatchupListProps = {
  title: string;
  tone: keyof typeof TONES;
  units: Unit[];
  /** Matchups that only hold once the winner has a tech. Listed under the plain ones. */
  withTech?: TechMatchup[];
};

export function MatchupList({
  title,
  tone,
  units,
  withTech = [],
}: MatchupListProps) {
  return (
    <Frame className="p-4 pb-5">
      <h2 className={`font-display text-lg ${TONES[tone].title}`}>{title}</h2>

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
                <Artwork
                  src={unit.thumbnail}
                  boxed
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

      {withTech.length > 0 && (
        <div className="mt-4 border-t border-edge/40 pt-3">
          <Fold
            title={TONES[tone].withTech}
            limit={TECH_ROWS}
            className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-4 gap-y-2.5"
          >
            {withTech.map(({ unit, ways }) => (
              <li key={unit.slug}>
                {/* The link takes the focus, and the tooltip shows with it. */}
                <Tooltip
                  title={ways[0][0].name}
                  content={[...new Set(ways.flat())].map((tech, index) => (
                    <div key={tech.id} className={index > 0 ? "mt-3" : ""}>
                      {/* Further techs get a title like the tooltip's own. */}
                      {index > 0 && (
                        <p className="mb-1 font-display text-sm text-ice">
                          {tech.name}
                        </p>
                      )}
                      <p className="flex items-center gap-1 text-credit-soft">
                        <CostIcon className="size-4" />
                        {tech.cost}
                      </p>
                      <p className="mt-1">{tech.description}</p>
                    </div>
                  ))}
                  focusable={false}
                >
                  <Link
                    href={`/units/${unit.slug}`}
                    className="group flex items-start gap-2.5"
                  >
                    {/* Dashed, as a tag is that a unit only has with a tech. */}
                    <Artwork
                      src={unit.thumbnail}
                      boxed
                      alt=""
                      width={174}
                      height={174}
                      sizes="3rem"
                      quality={90}
                      className="size-12 shrink-0 border border-dashed border-edge bg-void object-cover transition-colors group-hover:border-edge-bright"
                    />
                    <span className="min-w-0 text-base leading-tight">
                      <span className="block text-text">{unit.name}</span>
                      {/*
                       * A unit is named once. Any one of the ways does it, a
                       * line each. Techs that are needed together are joined
                       * by a plus. The words are for a screen reader: the
                       * caption above says them for the eye.
                       */}
                      {ways.map((techs, way) =>
                        techs.map((tech, index) => (
                          <span
                            key={`${way} ${tech.id}`}
                            className="mt-1 flex items-center gap-1.5 text-text-dim"
                          >
                            <Artwork
                              src={tech.icon}
                              boxed
                              alt=""
                              width={128}
                              height={128}
                              className="size-5 shrink-0 border border-edge/70 bg-row-dim p-px"
                            />
                            <span>
                              <span className="sr-only">
                                {index > 0 ? "and " : way > 0 ? "or " : "with "}
                              </span>
                              {tech.name.trim()}
                              {index < techs.length - 1 && (
                                <span aria-hidden="true">{"\u00a0+"}</span>
                              )}
                            </span>
                          </span>
                        )),
                      )}
                    </span>
                  </Link>
                </Tooltip>
              </li>
            ))}
          </Fold>
        </div>
      )}
    </Frame>
  );
}
