"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CONTROL } from "@/components/ui/control";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";

export type FilterOption = {
  id: string;
  label: string;
  icon?: ReactNode;
  checked: boolean;
  /** How many results there would be with this option on. */
  count: number;
};

export type FilterGroup = {
  id: string;
  label: string;
  /** Three options to a row, for a group whose labels are short. */
  compact?: boolean;
  options: FilterOption[];
};

type FilterMenuProps = {
  groups: FilterGroup[];
  onToggle: (groupId: string, optionId: string) => void;
};

/** A button that opens a panel of checkboxes, one group of them per filter. */
export function FilterMenu({ groups, onToggle }: FilterMenuProps) {
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    function closeOnOutsidePress(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }

    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      // Tabbing past the last checkbox closes the panel as well.
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className={`${CONTROL} flex items-center gap-2 pr-2.5 pl-3 ${
          open ? "border-edge text-white" : ""
        }`}
      >
        Filter
        <ChevronDownIcon
          className={`size-3.5 text-sky ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute top-[calc(100%+0.375rem)] left-0 z-40 flex w-[min(26rem,calc(100vw-2rem))] flex-col gap-4 border border-edge bg-void p-3 shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.6)]"
      >
        {groups.map((group) => (
          <fieldset key={group.id} className="min-w-0">
            <legend className="px-2 font-display text-sm text-ice">
              {group.label}
            </legend>
            <div
              className={`mt-1.5 grid gap-x-2 ${
                group.compact ? "grid-cols-3" : "sm:grid-cols-2"
              }`}
            >
              {group.options.map((option) => {
                // Turning this on would leave nothing to show.
                const isDeadEnd = !option.checked && option.count === 0;

                return (
                  <label
                    key={option.id}
                    className={`relative flex items-center gap-2.5 px-2 py-1.5 text-base text-text ${
                      isDeadEnd
                        ? "opacity-40"
                        : "cursor-pointer hover:bg-row-dim hover:text-white"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={option.checked}
                      disabled={isDeadEnd}
                      onChange={() => onToggle(group.id, option.id)}
                      className="peer sr-only"
                    />
                    {/* An empty box is known by its outline alone, so the
                        outline is brighter than the site's other edges. */}
                    <span className="grid size-4 shrink-0 place-items-center border border-edge-bright/60 text-transparent peer-checked:border-edge-bright peer-checked:bg-signal peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky">
                      <CheckIcon className="size-3" />
                    </span>
                    {option.icon && (
                      <span className="flex text-sky">{option.icon}</span>
                    )}
                    <span className="flex-1">{option.label}</span>
                    <span className="text-sm text-text-dim tabular-nums">
                      {option.count}
                      <span className="sr-only"> matching</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
