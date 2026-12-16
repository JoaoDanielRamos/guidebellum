import { useId } from "react";
import { Select } from "@/components/ui/select";
import type { ListQuery } from "@/lib/strategies/rules";

type SortByProps = {
  sort: ListQuery["sort"];
  onChange?: (sort: string) => void;
};

/** What order a list of strategies is in: the newest first, or the best. */
export function SortBy({ sort, onChange }: SortByProps) {
  const id = useId();

  return (
    <>
      <label htmlFor={id} className="text-base text-text-dim">
        Sort by
      </label>
      <Select
        id={id}
        value={sort}
        onChange={(event) => onChange?.(event.target.value)}
        className="min-w-36 text-base text-white"
      >
        <option value="new">New</option>
        <option value="top">Top Rated</option>
      </Select>
    </>
  );
}
