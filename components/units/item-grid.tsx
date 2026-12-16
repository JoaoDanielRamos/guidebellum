import { Artwork } from "@/components/ui/artwork";
import { Tooltip } from "@/components/ui/tooltip";
import type { Item } from "@/lib/game/items";

export function ItemGrid({ items }: { items: Item[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5">
      {items.map((item) => (
        <li key={item.id}>
          <Tooltip
            title={item.name}
            content={item.description}
            placement="beside"
            className="block bg-row p-1.5"
          >
            <Artwork
              src={item.icon}
              alt={item.name}
              width={128}
              height={128}
              className="h-auto w-full"
            />
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}
