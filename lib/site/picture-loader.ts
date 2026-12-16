"use client";

import pictures from "../../data/pictures.json" with { type: "json" };

/** The copies of the site's pictures, as `scripts/pictures.mjs` wrote them down. */
export type Made = {
  /** Changes when any picture does. */
  version: string;
  /** Which widths each picture has a smaller copy at, by its address. */
  copies: Record<string, number[] | undefined>;
};

/**
 * Sends a picture as one of the copies made of it when the site is built, in
 * place of having the host resize it: the smallest one that is wide enough for
 * its place, or the copy at the picture's own size. A picture the site has no
 * copies of is sent from where it is.
 *
 * A copy's address ends in the version of the pictures. A browser is told to
 * keep a copy for good, and a changed picture reaches it under a new address.
 */
export default function pictureLoader(
  { src, width }: { src: string; width: number },
  { version, copies }: Made = pictures,
): string {
  const steps = copies[src];
  if (!steps) return src;

  const step = steps.find((one) => one >= width);
  return `/_pictures/${step ?? "full"}${src.replace(/\.\w+$/, "")}.webp?v=${version}`;
}
