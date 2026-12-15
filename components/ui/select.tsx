import type { ComponentProps } from "react";
import { CONTROL } from "@/components/ui/control";
import { ChevronDownIcon } from "@/components/ui/icons";

/** The browser's own menu of options, drawn like the site's other controls. */
export function Select({
  className = "",
  ...select
}: ComponentProps<"select">) {
  return (
    <span className="relative">
      <select
        {...select}
        className={`${CONTROL} appearance-none pr-8 pl-3 ${className}`}
      />
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-sky" />
    </span>
  );
}
