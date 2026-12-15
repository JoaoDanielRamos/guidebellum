import { GameIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import type { UnitTag } from "@/lib/game/units";

export function UnitTags({ tags }: { tags: UnitTag[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <li key={tag.id}>
          <Tooltip
            title={tag.name}
            content={
              <>
                <p>{tag.description}</p>
                {tag.tech && (
                  <p className="mt-1 text-text-dim">Gained with {tag.tech}.</p>
                )}
              </>
            }
            className={`flex items-center gap-2 border py-1 pr-5 pl-3 text-base text-text-dim ${
              tag.tech
                ? "border-dashed border-edge"
                : "border-transparent bg-chip"
            }`}
          >
            <GameIcon src={tag.icon} className="size-4 text-sky" />
            {tag.name}
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}
