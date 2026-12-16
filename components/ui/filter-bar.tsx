import type { ReactNode } from "react";
import { FilterMenu } from "@/components/ui/filter-menu";
import { CloseIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import type { Filters } from "@/components/ui/use-filters";

type FilterBarProps<Item> = {
  filters: Filters<Item>;
  /** How many items there are before any filter. */
  total: number;
  /** What the items are called, in the plural. */
  noun: string;
  /** Further controls, placed after the filters. */
  children?: ReactNode;
  className?: string;
};

/**
 * The row above a filtered list: the filter menu, how much of the list is
 * left, and a chip for each chosen option that removes it when pressed.
 */
export function FilterBar<Item>({
  filters,
  total,
  noun,
  children,
  className = "",
}: FilterBarProps<Item>) {
  const { shown, groups, toggle, clear } = filters;
  // In the order of the menu, whatever order they were picked in.
  const active = groups.flatMap((group) =>
    group.options
      .filter(({ checked }) => checked)
      .map((option) => ({ group, option })),
  );

  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-2.5 text-base text-text-dim ${className}`}
    >
      <FilterMenu groups={groups} onToggle={toggle} />

      {/* On a phone this takes a row of its own, under the controls. */}
      <div className="order-last flex min-h-7 basis-full flex-wrap items-center gap-x-3 gap-y-1.5 sm:order-none sm:min-w-0 sm:flex-1 sm:basis-0">
        {/* One number in both wordings, so that it runs from the whole list to what a filter leaves. */}
        <p aria-live="polite">
          <RunningNumber value={active.length > 0 ? shown.size : total} />
          {active.length > 0 ? ` of ${total} ${noun}` : ` ${noun}`}
        </p>
        {active.length > 0 && (
          <>
            <ul className="flex flex-wrap items-center gap-1.5">
              {active.map(({ group, option }) => (
                <li key={`${group.id}:${option.id}`}>
                  <button
                    type="button"
                    onClick={() => toggle(group.id, option.id)}
                    className="flex h-7 items-center gap-1.5 border border-edge-bright bg-signal pr-1.5 pl-2 text-white transition-colors hover:bg-steel"
                  >
                    <span className="sr-only">
                      Remove filter: {group.label}{" "}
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
              onClick={clear}
              className="text-sky underline-offset-4 hover:underline"
            >
              Clear filters
            </button>
          </>
        )}
      </div>

      {children}
    </div>
  );
}
