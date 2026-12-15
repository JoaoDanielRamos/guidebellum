import { useId } from "react";
import { Select } from "@/components/ui/select";
import { SORTS, type ListQuery } from "@/lib/strategies/rules";

type Sort = ListQuery["sort"];

const NAMES: Record<Sort, string> = { new: "New", top: "Top Rated" };

type SortByProps = {
  sort: Sort;
  onChange?: (sort: Sort) => void;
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
        onChange={(event) => onChange?.(event.target.value as Sort)}
        className="min-w-36 text-base text-white"
      >
        {SORTS.map((one) => (
          <option key={one} value={one}>
            {NAMES[one]}
          </option>
        ))}
      </Select>
    </>
  );
}
