import { HALO } from "@/components/board/board-look";
import { BoardStage } from "@/components/board/stage/board-stage";
import type { SquadNote } from "@/components/board/stage/name-tag";
import type { StageUnit } from "@/components/board/stage/squad-face";
import { buildings, catalog } from "@/lib/board/boards";
import type { OpenLayout } from "@/lib/board/layout";
import { sideOf, squadKey } from "@/lib/board/placement";
import { standingWhereTouched } from "@/lib/board/untouched";
import { items } from "@/lib/game/items";

/** As much of each unit on the board as the stage draws, and no more. */
function unitsOn(layout: OpenLayout): Map<string, StageUnit> {
  return new Map(
    layout.squads.flatMap(({ unit: slug }) => {
      const unit = catalog.units.get(slug);
      if (!unit) return [];

      const { name, thumbnail, formation } = unit;
      // Only the items its squads carry go to the browser, and of each only
      // what a badge needs.
      const carried = unit.items
        .filter(({ id }) => layout.squads.some((squad) => squad.item === id))
        .map((item) => ({ id: item.id, name: item.name, icon: item.icon }));
      return [
        [slug, { slug, name, thumbnail, formation, items: carried }] as const,
      ];
    }),
  );
}

/**
 * What each squad's name tag adds: its unit's tech and the item it carries,
 * each with its picture.
 */
function notesOn(layout: OpenLayout): Record<string, SquadNote> {
  const notes: Record<string, SquadNote> = {};

  for (const squad of layout.squads) {
    const unit = catalog.units.get(squad.unit);
    const kit = layout.armies[sideOf(layout.at, squad)].kits[squad.unit];
    const techs = (kit?.techs ?? []).flatMap((id) => {
      const tech = unit?.techs.find((one) => one.id === id);
      return tech ? [{ name: tech.name, icon: tech.icon }] : [];
    });
    const carried = items.find((one) => one.id === squad.item);
    const item = carried && { name: carried.name, icon: carried.icon };

    if (techs.length > 0 || item) notes[squadKey(squad)] = { techs, item };
  }

  return notes;
}

/** The board of a strategy, to look at and to point at. */
export function BoardView({ layout }: { layout: OpenLayout }) {
  const seat = layout.at;

  return (
    <div className="@container mx-auto max-w-5xl">
      <div className="mx-auto w-fit max-w-full">
        <div className="relative">
          {/* The light around each half lies behind the part that scrolls,
              which would cut it off. */}
          <div
            aria-hidden
            style={{ height: `calc(100% * ${seat.enemy.rows} / ${seat.rows})` }}
            className={`pointer-events-none absolute inset-x-0 top-0 ${HALO.enemy}`}
          />
          <div
            aria-hidden
            style={{ height: `calc(100% * ${seat.field.rows} / ${seat.rows})` }}
            className={`pointer-events-none absolute inset-x-0 bottom-0 ${HALO.yours}`}
          />
          <div className="relative overflow-x-auto">
            <BoardStage
              readOnly
              seat={seat}
              squads={layout.squads}
              unitsBySlug={unitsOn(layout)}
              buildings={standingWhereTouched(layout, buildings)}
              notes={notesOn(layout)}
            />
          </div>
        </div>
        <p className="mt-2 text-base text-text-dim">
          Point at a squad for its name, level, tech and item.
        </p>
      </div>
    </div>
  );
}
