import { useState, type ReactNode } from "react";
import type { FilterGroup } from "@/components/ui/filter-menu";
import { track } from "@/lib/site/analytics";

type Option = {
  id: string;
  label: string;
  icon?: ReactNode;
};

/** One way of narrowing a list down. Each becomes a group in the filter menu. */
export type Filter<Item> = {
  id: string;
  label: string;
  /** Whether an item has to match every chosen option or just one of them. */
  needs: "every" | "any";
  compact?: boolean;
  options: Option[];
  has: (item: Item, optionId: string) => boolean;
};

/** A chosen option, with the filter it belongs to. */
export type ActiveFilter = {
  filterId: string;
  filterLabel: string;
  option: Option;
};

/** The ids of the chosen options, by filter id. */
type Chosen = Record<string, string[]>;

function passes<Item>(item: Item, filters: Filter<Item>[], chosen: Chosen) {
  return filters.every((filter) => {
    const ids = chosen[filter.id] ?? [];
    if (ids.length === 0) return true;

    return filter.needs === "every"
      ? ids.every((id) => filter.has(item, id))
      : ids.some((id) => filter.has(item, id));
  });
}

export type Filters<Item> = {
  /** The items that pass every filter. */
  shown: Set<Item>;
  /** The chosen options, in the order of the menu. */
  active: ActiveFilter[];
  /** The filters as the menu shows them, with a count beside each option. */
  groups: FilterGroup[];
  toggle: (filterId: string, optionId: string) => void;
  clear: () => void;
};

/** Keeps track of which filter options are chosen and what they leave of a list. */
export function useFilters<Item>(
  items: Item[],
  filters: Filter<Item>[],
): Filters<Item> {
  const [chosen, setChosen] = useState<Chosen>({});

  const shown = new Set(items.filter((item) => passes(item, filters, chosen)));
  // In the order of the menu, whatever order they were picked in.
  const active = filters.flatMap((filter) =>
    filter.options
      .filter((option) => chosen[filter.id]?.includes(option.id))
      .map((option) => ({
        filterId: filter.id,
        filterLabel: filter.label,
        option,
      })),
  );

  const groups = filters.map((filter) => {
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
          count: items.filter((item) => passes(item, filters, withOption))
            .length,
        };
      }),
    };
  });

  function toggle(filterId: string, optionId: string) {
    track("filter_toggled", {
      filter: filterId,
      option: optionId,
      on: !chosen[filterId]?.includes(optionId),
    });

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

  return { shown, active, groups, toggle, clear: () => setChosen({}) };
}
