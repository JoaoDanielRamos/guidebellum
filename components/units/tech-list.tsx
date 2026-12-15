import { Artwork } from "@/components/ui/artwork";
import { ICON_GROUND } from "@/components/ui/icon-ground";
import { CostIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import type { Tech } from "@/lib/game/units";

export function TechList({ techs }: { techs: Tech[] }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {techs.map((tech) => (
        <li key={tech.id}>
          <Tooltip
            title={tech.name}
            content={tech.description}
            placement="beside"
            className="flex items-stretch bg-row"
          >
            <span
              className={`grid size-14 shrink-0 place-items-center ${ICON_GROUND.tech.ground}`}
            >
              <Artwork
                src={tech.icon}
                alt=""
                width={128}
                height={128}
                className="size-10"
              />
            </span>
            <span className="flex flex-1 items-center justify-center px-3 text-center text-xl leading-tight text-white">
              {tech.name}
            </span>
            <span className="flex w-20 shrink-0 items-center gap-1.5 text-xl text-credit-soft">
              <CostIcon className="size-5" />
              {tech.cost}
            </span>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}
