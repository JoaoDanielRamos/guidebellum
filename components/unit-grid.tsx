"use client";

import { useId, useState, type ReactNode } from "react";
import { CONTROL } from "@/components/control";
import { FilterMenu, type FilterGroup } from "@/components/filter-menu";
import {
  ChevronDownIcon,
  CloseIcon,
  CostIcon,
  GameIcon,
  SortIcon,
  StatIcon,
} from "@/components/icons";
import { STATS } from "@/lib/stats";
import type { Tag, UnitStats } from "@/lib/units";

type GridUnit = {
  slug: string;
  /** Ids of the tags the unit has or can gain with a tech. */
  tags: string[];
  stats: UnitStats;
  card: ReactNode;
};

/** One way of narrowing the grid down. Each becomes a group in the filter menu. */
type Filter = {
  id: string;
  label: string;
  /** Whether a unit has to match every chosen option or just one of them. */
  needs: "every" | "any";
  compact?: boolean;
  options: { id: string; label: string; icon: ReactNode }[];
  has: (unit: GridUnit, optionId: string) => boolean;
};

/** The ids of the chosen options, by filter id. */
type Chosen = Record<string, string[]>;

function buildFilters(tags: Tag[], units: GridUnit[]): Filter[] {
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

function passes(unit: GridUnit, filters: Filter[], chosen: Chosen) {
  return filters.every((filter) => {
    const ids = chosen[filter.id] ?? [];
    if (ids.length === 0) return true;

    return filter.needs === "every"
      ? ids.every((id) => filter.has(unit, id))
      : ids.some((id) => filter.has(unit, id));
  });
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
  const [chosen, setChosen] = useState<Chosen>({});
  const [sortKey, setSortKey] = useState("");
  const [highFirst, setHighFirst] = useState(true);

  const filters = buildFilters(tags, units);
  const shown = units.filter((unit) => passes(unit, filters, chosen));
  // In the order of the menu, whatever order they were picked in.
  const active = filters.flatMap((filter) =>
    filter.options
      .filter((option) => chosen[filter.id]?.includes(option.id))
      .map((option) => ({ filter, option })),
  );

  const groups: FilterGroup[] = filters.map((filter) => {
    const ids = chosen[filter.id] ?? [];

    return {
      id: filter.id,
      label: filter.label,
      compact: filter.compact,
      options: filter.options.map((option) => {
        // The selection with this option on. Where one match is enough, the
        // group's other options do not narrow what this one would show.
        const withOption = {
          ...chosen,
          [filter.id]:
            filter.needs === "every" ? [...ids, option.id] : [option.id],
        };

        return {
          ...option,
          checked: ids.includes(option.id),
          count: units.filter((unit) => passes(unit, filters, withOption))
            .length,
        };
      }),
    };
  });

  const sortStat = STATS.find((stat) => stat.key === sortKey);
  // Units that tie keep the game's order, whichever way the sort runs.
  const ordered = sortStat
    ? [...units].sort(
        (a, b) =>
          (sortStat.rank(a.stats) - sortStat.rank(b.stats)) *
          (highFirst ? -1 : 1),
      )
    : units;

  function toggle(filterId: string, optionId: string) {
    setChosen((current) => {
      const ids = current[filterId] ?? [];

      return {
        ...current,
        [filterId]: ids.includes(optionId)
          ? ids.filter((id) => id !== optionId)
          : [...ids, optionId],
      };
    });
  }

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-base text-text-dim">
        <FilterMenu groups={groups} onToggle={toggle} />

        {/* On a phone this takes a row of its own, under the two controls. */}
        <div className="order-last flex min-h-7 basis-full flex-wrap items-center gap-x-3 gap-y-1.5 sm:order-none sm:min-w-0 sm:flex-1 sm:basis-0">
          <p aria-live="polite">
            {active.length > 0
              ? `${shown.length} of ${units.length} units`
              : `${units.length} units`}
          </p>
          {active.length > 0 && (
            <>
              <ul className="flex flex-wrap items-center gap-1.5">
                {active.map(({ filter, option }) => (
                  <li key={`${filter.id}:${option.id}`}>
                    <button
                      type="button"
                      onClick={() => toggle(filter.id, option.id)}
                      className="flex h-7 items-center gap-1.5 border border-edge-bright bg-signal pr-1.5 pl-2 text-white transition-colors hover:bg-steel"
                    >
                      <span className="sr-only">
                        Remove filter: {filter.label}{" "}
                      </span>
                      {option.icon}
                      {option.label}
                      <CloseIcon className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setChosen({})}
                className="text-sky underline-offset-4 hover:underline"
              >
                Clear filters
              </button>
            </>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <label htmlFor={sortId}>Sort by</label>
          <span className="relative">
            <select
              id={sortId}
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value)}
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
              onClick={() => setHighFirst((current) => !current)}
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
      </div>

      {shown.length === 0 && (
        <p className="mt-6 text-xl text-text">No units match these filters.</p>
      )}

      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {ordered.map((unit) => (
          <li
            key={unit.slug}
            hidden={!shown.includes(unit)}
            className="relative"
          >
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
