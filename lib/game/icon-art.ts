import type { Reinforcement } from "@/lib/game/reinforcements";
import type { TowerUpgrade } from "@/lib/game/tower-upgrades";

/**
 * How an icon is drawn: as a picture, or as a sign in one colour. Most
 * reinforcements have a picture, and every tower upgrade has a sign.
 */
export function artOf(
  of: Pick<Reinforcement, "glyph"> | TowerUpgrade,
): "picture" | "glyph" {
  return "glyph" in of && !of.glyph ? "picture" : "glyph";
}
