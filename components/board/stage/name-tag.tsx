import Image from "next/image";
import { SIDE_LABEL } from "@/components/board/board-look";
import { at } from "@/components/board/stage/stage-area";
import type { Side } from "@/lib/board/layout";
import type { Area } from "@/lib/board/types";

/** How many squares from the board's edge a name is centred, at the nearest. */
const TAG_ROOM = 5;

/**
 * A tech or an item under a squad's name: what it is called, and its picture.
 */
export type NotePick = { name: string; icon: string };

/** What a board that is only looked at says of a squad, under its name. */
export type SquadNote = { techs: NotePick[]; item?: NotePick };

/** The ground under a pick's picture, as the lists beside the board have it. */
const NOTE_GROUND = { tech: "bg-steel", item: "bg-row" };

/** A line of a tag: a pick's picture and its name. */
const PICK = "mt-1.5 flex items-center gap-2 text-sm leading-none text-text";

/** A pick's picture in a small square, before its name. */
function NoteIcon({
  icon,
  art,
}: {
  icon: string;
  art: keyof typeof NOTE_GROUND;
}) {
  return (
    <span className={`block size-7 shrink-0 p-0.5 ${NOTE_GROUND[art]}`}>
      <Image
        src={icon}
        alt=""
        width={128}
        height={128}
        unoptimized
        className="size-full object-contain"
      />
    </span>
  );
}

type NameTagProps = {
  name: string;
  note?: SquadNote;
  area: Area;
  side: Side;
  /** How many columns the stage has. */
  columns: number;
};

/**
 * The name of the squad under the pointer, over the squad, or under it at the
 * top of the board, where there is no room over it.
 */
export function NameTag({ name, note, area, side, columns }: NameTagProps) {
  const picks = (note?.techs.length ?? 0) + (note?.item ? 1 : 0);
  // A tag with picks under the name is tall, and needs more room over it.
  const under = area.row < 2 + picks * 3;
  const middle = area.column + area.columns / 2;
  const place = `absolute -translate-x-1/2 border whitespace-nowrap ${
    under ? "top-1" : "bottom-1"
  } ${SIDE_LABEL[side]}`;

  return (
    <p
      aria-hidden
      style={at({
        column: Math.min(columns - TAG_ROOM, Math.max(TAG_ROOM, middle)),
        row: under ? area.row + area.rows : area.row,
        columns: 0,
        rows: 0,
      })}
      className="pointer-events-none absolute z-40"
    >
      {picks === 0 ? (
        <span
          className={`${place} bg-void/95 px-1.5 py-0.5 text-sm leading-none font-semibold`}
        >
          {name}
        </span>
      ) : (
        // With picks to list it is a card, as the site's tooltips are: the
        // name over a line, and room and a shadow around it.
        <span
          className={`${place} bg-void px-2.5 pt-2 pb-2.5 shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.6)]`}
        >
          <span className="block border-b border-current/25 pb-1.5 font-display text-xs leading-none">
            {name}
          </span>
          {note?.techs.map((tech) => (
            <span key={tech.name} className={PICK}>
              <NoteIcon icon={tech.icon} art="tech" />
              {tech.name}
            </span>
          ))}
          {note?.item && (
            <span className={PICK}>
              <NoteIcon icon={note.item.icon} art="item" />
              <span>
                <span className="text-text-dim">Item</span> {note.item.name}
              </span>
            </span>
          )}
        </span>
      )}
    </p>
  );
}
