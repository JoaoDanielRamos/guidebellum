"use client";

import { useId, useState, type ReactNode } from "react";
import { CONTROL } from "@/components/ui/control";
import { FilterBar } from "@/components/ui/filter-bar";
import {
  ChevronDownIcon,
  CostIcon,
  GameIcon,
  SortIcon,
  StatIcon,
} from "@/components/ui/icons";
import { useFilters, type Filter } from "@/components/ui/use-filters";
import { STATS } from "@/lib/game/stats";
import type { Tag, UnitStats } from "@/lib/game/units";
import { track } from "@/lib/site/analytics";

type GridUnit = {
  slug: string;
  /** Ids of the tags the unit has or can gain with a tech. */
  tags: string[];
  stats: UnitStats;
  card: ReactNode;
};

function buildFilters(tags: Tag[], units: GridUnit[]): Filter<GridUnit>[] {
  const costs = [...new Set(units.map((unit) => unit.stats.cost))].sort(
    (a, b) => a - b,
  );

  return [
    {
      id: "tag",
      label: "Tag",
      needs: "every",
      options: tags.map((tag) => ({
        id: tag.id,
        label: tag.name,
        icon: <GameIcon src={tag.icon} className="size-4" />,
      })),
      has: (unit, id) => unit.tags.includes(id),
    },
    {
      id: "cost",
      label: "Cost",
      needs: "any",
      compact: true,
      options: costs.map((cost) => ({
        id: String(cost),
        label: String(cost),
        icon: <CostIcon className="size-4" />,
      })),
      has: (unit, id) => String(unit.stats.cost) === id,
    },
  ];
}

type UnitGridProps = {
  /** In the order of the game's own tag filter. */
  tags: Tag[];
  /** In the game's order, which is what the grid shows until a sort is chosen. */
  units: GridUnit[];
};

/** The unit cards under a filter menu and a sort control. */
export function UnitGrid({ tags, units }: UnitGridProps) {
  const sortId = useId();
  const [sortKey, setSortKey] = useState("");
  const [highFirst, setHighFirst] = useState(true);
  const filters = useFilters(units, buildFilters(tags, units));
  const { shown } = filters;

  const sortStat = STATS.find((stat) => stat.key === sortKey);
  // Units that tie keep the game's order, whichever way the sort runs.
  const ordered = sortStat
    ? [...units].sort(
        (a, b) =>
          (sortStat.rank(a.stats) - sortStat.rank(b.stats)) *
          (highFirst ? -1 : 1),
      )
    : units;

  return (
    <>
      <FilterBar filters={filters} total={units.length} noun="units">
        <div className="ml-auto flex items-center gap-2">
          <label htmlFor={sortId}>Sort by</label>
          <span className="relative">
            <select
              id={sortId}
              value={sortKey}
              onChange={(event) => {
                setSortKey(event.target.value);
                track("unit_sort_changed", {
                  by: event.target.value || "game-order",
                  high_first: highFirst,
                });
              }}
              className={`${CONTROL} appearance-none pr-8 pl-3`}
            >
              <option value="">Game order</option>
              {STATS.map((stat) => (
                <option key={stat.key} value={stat.key}>
                  {stat.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-sky" />
          </span>
          {sortStat && (
            <button
              type="button"
              title={highFirst ? "High to low" : "Low to high"}
              aria-label={
                highFirst
                  ? "Sorted high to low. Switch to low to high"
                  : "Sorted low to high. Switch to high to low"
              }
              onClick={() => {
                setHighFirst(!highFirst);
                track("unit_sort_changed", {
                  by: sortKey,
                  high_first: !highFirst,
                });
              }}
              className={`${CONTROL} grid w-9 place-items-center`}
            >
              <SortIcon
                className={`size-5 text-sky transition-transform duration-150 motion-reduce:transition-none ${
                  highFirst ? "" : "-scale-y-100"
                }`}
              />
            </button>
          )}
        </div>
      </FilterBar>

      {shown.size === 0 && (
        <p className="mt-6 text-xl text-text">No units match these filters.</p>
      )}

      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {ordered.map((unit) => (
          <li key={unit.slug} hidden={!shown.has(unit)} className="relative">
            {unit.card}
            {/* The value the grid is sorted on, so the order explains itself. */}
            {sortStat && (
              <p
                className={`pointer-events-none absolute top-1.5 right-1.5 z-10 flex items-center gap-1.5 border border-edge/70 bg-void/85 py-0.5 pr-2 pl-1.5 text-base ${
                  sortStat.key === "cost" ? "text-credit" : "text-white"
                }`}
              >
                <StatIcon stat={sortStat} className="size-4 text-sky" />
                <span className="sr-only">{sortStat.label}:</span>
                {sortStat.format(unit.stats)}
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
