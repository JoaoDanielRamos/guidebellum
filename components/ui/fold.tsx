"use client";

import { Children, useId, useState, type ReactNode } from "react";
import { ChevronDownIcon } from "@/components/ui/icons";

// A list this little over its limit is shown whole: folding it would hide one
// or two items to save a line at most.
const SLACK = 2;

type FoldProps = {
  /** What the list is, said above it. */
  title: string;
  /** How many items show while the list is folded. */
  limit: number;
  /** For the list itself. */
  className?: string;
  /** The list's items, each an `li`. */
  children: ReactNode;
};

/**
 * A titled list that shows its first items and keeps the rest behind a button,
 * so a long one does not push down what follows it. The button sits beside the
 * title, where opening the list does not move it from under the pointer.
 */
export function Fold({ title, limit, className = "", children }: FoldProps) {
  const [open, setOpen] = useState(false);
  const id = useId();

  const items = Children.toArray(children);
  const hidden = items.length - limit;
  const folds = hidden > SLACK;

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-base text-text-dim">{title}</h3>

        {folds && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
            className="flex items-center gap-1.5 text-base text-sky underline-offset-4 hover:underline"
          >
            {open ? "Show Fewer" : `Show ${hidden} More`}
            <ChevronDownIcon
              className={`size-3 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </button>
        )}
      </div>

      <ul id={id} className={className}>
        {folds && !open ? items.slice(0, limit) : items}
      </ul>
    </>
  );
}
