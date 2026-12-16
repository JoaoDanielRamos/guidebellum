import patchData from "@/data/patch.json";
import { getUnit, type Unit } from "@/lib/game/units";

/** Which way one change goes for the unit. `mixed` is one that cuts both ways. */
export type PatchEffect = "buff" | "nerf" | "mixed";

export type PatchChange = {
  /** The tech that changed. Left out when it was the unit itself. */
  tech?: string;
  /** What changed, followed by the old and the new value where there are two. */
  what: string;
  was?: string;
  now?: string;
  effect: PatchEffect;
};

/** What an update did to a unit, taking all of its changes together. */
export type PatchVerdict = "buffed" | "nerfed" | "balanced";

export type UnitPatch = {
  verdict: PatchVerdict;
  changes: PatchChange[];
};

/**
 * The last update that changed any unit. The game's files only hold the
 * numbers as they are now, so what changed is written down by hand from the
 * developers' notes, linked here. See `data/patch.json`.
 */
export const patch = {
  name: patchData.name,
  notes: patchData.notes,
};

const changesBySlug = patchData.units as Record<
  string,
  PatchChange[] | undefined
>;

// A slug or a tech name typed wrong would leave a unit without its mark and
// nobody the wiser, so the build stops on one.
for (const [slug, changes = []] of Object.entries(changesBySlug)) {
  const unit = getUnit(slug);
  if (!unit) throw new Error(`data/patch.json names no unit: ${slug}`);

  // One of the game's tech names ends in a space.
  const techs = new Set(unit.techs.map((tech) => tech.name.trim()));
  for (const { tech } of changes) {
    if (tech !== undefined && !techs.has(tech)) {
      throw new Error(`data/patch.json: ${unit.name} has no tech "${tech}"`);
    }
  }
}

/** Buffed if every change helps the unit, nerfed if every one hurts it, balanced otherwise. */
function verdictOf(changes: PatchChange[]): PatchVerdict {
  if (changes.every((change) => change.effect === "buff")) return "buffed";
  if (changes.every((change) => change.effect === "nerf")) return "nerfed";
  return "balanced";
}

/** What the last update changed on a unit, if it changed anything. */
export function getUnitPatch(unit: Unit): UnitPatch | undefined {
  const changes = changesBySlug[unit.slug];
  if (!changes?.length) return undefined;

  return { verdict: verdictOf(changes), changes };
}
