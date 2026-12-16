import Link from "next/link";
import { CardCarousel } from "@/components/ui/card-carousel";
import { Frame, frameStyles } from "@/components/ui/frame";
import { ChevronsIcon } from "@/components/ui/icons";
import { SectionTab } from "@/components/ui/section-tab";
import { Formation } from "@/components/units/formation";
import { ItemGrid } from "@/components/units/item-grid";
import { MatchupList } from "@/components/units/matchup-list";
import {
  ReinforcementCard,
  ReinforcementCardTints,
} from "@/components/units/reinforcement-card";
import { TechList } from "@/components/units/tech-list";
import { UnitArt } from "@/components/units/unit-art";
import { UnitStats } from "@/components/units/unit-stats";
import { UnitTags } from "@/components/units/unit-tags";
import { UpdateMark } from "@/components/units/update-mark";
import { getUnitChanges } from "@/lib/game/game-update";
import { getUnitItems } from "@/lib/game/items";
import { getUnitReinforcements } from "@/lib/game/reinforcements";
import {
  getAdjacentUnits,
  getMatchups,
  getUnitTags,
  levels,
  type Unit,
} from "@/lib/game/units";

export function UnitProfile({ unit }: { unit: Unit }) {
  const { previous, next } = getAdjacentUnits(unit);
  const { strongAgainst, weakAgainst, strongWithTech, weakToTech } =
    getMatchups(unit);
  const items = getUnitItems(unit);
  // The cheapest first, as on the page of every card.
  const reinforcements = getUnitReinforcements(unit).toSorted(
    (a, b) => a.cost - b.cost,
  );
  const changes = getUnitChanges(unit);

  return (
    <article>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex w-fit items-center gap-3 bg-void/80 px-2 py-2">
            <Link
              href={`/units/${previous.slug}`}
              aria-label={`Previous unit: ${previous.name}`}
              className="text-signal transition-colors hover:text-sky"
            >
              <ChevronsIcon className="size-8" />
            </Link>
            <h1 className="min-w-48 text-center font-display text-2xl text-ice">
              {unit.name}
            </h1>
            <Link
              href={`/units/${next.slug}`}
              aria-label={`Next unit: ${next.name}`}
              className="text-signal transition-colors hover:text-sky"
            >
              <ChevronsIcon className="size-8 rotate-180" />
            </Link>
          </div>
          <p className="mt-3 text-2xl text-text">{unit.subname}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/lab/${unit.slug}`}
            className={`${frameStyles({ shape: "button", tone: "raised" })} px-5 py-2 font-display text-sm uppercase text-ice transition-colors hover:text-white sm:px-8`}
          >
            Open in the lab
          </Link>
          <Link
            href="/"
            className={`${frameStyles({ shape: "button", tone: "raised" })} px-5 py-2 font-display text-sm uppercase text-ice transition-colors hover:text-white sm:px-8`}
          >
            All units
          </Link>
        </div>
      </div>

      {/*
       * The artwork with what the unit is beside it, then the matchups: under
       * both on a small screen, and from `lg` up under the description, where
       * the artwork keeps the left column to itself.
       */}
      <div className="mt-8 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-5 gap-y-6 sm:grid-cols-[10rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8">
        {/* The game's card art is 340x724, so it is never shown much wider than that. */}
        <UnitArt
          unit={unit}
          crop="painting"
          alt={`${unit.name} artwork`}
          sizes="(min-width: 64rem) 14rem, (min-width: 40rem) 10rem, 7rem"
          preload
          // Above what follows it, where the tooltip of its update mark opens.
          className="z-10 self-start lg:row-span-2"
        >
          {changes && <UpdateMark {...changes} placement="below" />}
        </UnitArt>

        <div className="flex flex-col gap-5">
          <p className="max-w-prose text-xl text-text">{unit.description}</p>
          <UnitTags tags={getUnitTags(unit)} />
        </div>

        <div className="col-span-2 grid gap-4 self-start md:grid-cols-2 lg:col-span-1 lg:col-start-2">
          <MatchupList
            title="Strong against"
            tone="strong"
            units={strongAgainst}
            withTech={strongWithTech}
          />
          <MatchupList
            title="Weak against"
            tone="weak"
            units={weakAgainst}
            withTech={weakToTech}
          />
        </div>
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-[20rem_minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-label="Stats">
          <SectionTab>Stats</SectionTab>
          <div className="mt-5 flex flex-col gap-6">
            <UnitStats
              stats={unit.stats}
              levels={levels}
              levelExp={unit.levelExp}
              killExp={unit.killExp}
            />
            <Formation
              count={unit.stats.unitCount}
              formation={unit.formation}
            />
          </div>
        </section>

        <section aria-label="Tech">
          <SectionTab>Tech</SectionTab>
          <Frame className="p-3 pb-5">
            <TechList techs={unit.techs} />
          </Frame>
        </section>

        <section aria-label="Items" className="md:col-span-2 lg:col-span-1">
          <SectionTab>Items</SectionTab>
          <Frame className="p-3 pb-5">
            {items.length > 0 ? (
              <>
                <p className="mb-3 text-base text-text-dim">
                  Equipment {unit.name} can mount in 1v1 and 2v2.
                </p>
                <ItemGrid items={items} />
              </>
            ) : (
              <p className="text-text-dim">
                {unit.name} cannot mount equipment.
              </p>
            )}
          </Frame>
        </section>
      </div>

      {reinforcements.length > 0 && (
        <section aria-label="Reinforcements" className="mt-10">
          <SectionTab>Reinforcements</SectionTab>
          <ReinforcementCardTints />
          <CardCarousel
            label="Reinforcements"
            caption={
              <>
                Cards for {unit.name} that can be offered between rounds.{" "}
                {/* Underlined, since inside a sentence colour alone must not be what marks a link. */}
                <Link
                  href="/upgrades"
                  className="text-sky underline decoration-sky/40 underline-offset-4 transition-colors hover:decoration-sky"
                >
                  All powers and upgrades
                </Link>
              </>
            }
            slides={reinforcements.map((reinforcement) => ({
              id: reinforcement.id,
              content: <ReinforcementCard reinforcement={reinforcement} />,
            }))}
          />
        </section>
      )}
    </article>
  );
}
