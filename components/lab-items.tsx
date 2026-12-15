import { Artwork } from "@/components/ui/artwork";
import { CostIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import type { Item } from "@/lib/game/items";

type LabItemsProps = {
  /** The items the unit can mount. */
  items: Item[];
  mounted: Item[];
  onToggle: (item: Item) => void;
};

/** The unit's items as a grid to pick from, with the mounted ones spelled out below. */
export function LabItems({ items, mounted, onToggle }: LabItemsProps) {
  return (
    <>
      {/* On a small screen a tooltip would cover the result bar, and the
          mounted items are described under the grid anyway. */}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5 max-lg:**:[[role=tooltip]]:hidden">
        {items.map((item) => (
          <li key={item.id}>
            <Tooltip
              title={item.name}
              content={item.description}
              focusable={false}
            >
              <button
                type="button"
                aria-label={item.name}
                aria-pressed={mounted.includes(item)}
                onClick={() => onToggle(item)}
                className="block w-full border border-transparent bg-row p-1.5 transition-colors hover:border-edge aria-pressed:border-edge-bright aria-pressed:bg-signal"
              >
                <Artwork
                  src={item.icon}
                  alt=""
                  width={128}
                  height={128}
                  className="h-auto w-full"
                />
              </button>
            </Tooltip>
          </li>
        ))}
      </ul>

      {mounted.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {mounted.map((item) => (
            <li key={item.id} className="flex items-stretch bg-signal-deep">
              <span className="w-14 shrink-0 bg-row p-1.5">
                <Artwork
                  src={item.icon}
                  alt=""
                  width={128}
                  height={128}
                  className="h-auto w-full"
                />
              </span>
              <div className="min-w-0 flex-1 px-3 py-2">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-xl leading-tight text-white">
                    {item.name}
                  </p>
                  <p className="flex shrink-0 items-center gap-1 text-credit-soft">
                    {item.cost === undefined ? (
                      "No card price"
                    ) : item.cost > 0 ? (
                      <>
                        <CostIcon className="size-4 self-center" />
                        <span className="sr-only">Cost:</span>
                        {item.cost}
                      </>
                    ) : (
                      "Free"
                    )}
                  </p>
                </div>
                <p className="mt-1 text-base text-text">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
