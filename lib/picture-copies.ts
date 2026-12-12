/** Which widths each of the site's pictures has a smaller copy at, by its address. */
export type Copies = Record<string, number[] | undefined>;

/** The copies as `scripts/pictures.mjs` wrote them down. */
export type Made = {
  /** Changes when any picture does. */
  version: string;
  copies: Copies;
};

/**
 * Where the copy of a picture stands that is wide enough for a place of this
 * width: the smallest one that is, or the copy at the picture's own size. A
 * picture the site has no copies of is sent from where it is.
 *
 * A copy's address ends in the version of the pictures. A browser is told to
 * keep a copy for good, and a changed picture reaches it under a new address.
 */
export function copyAddress(
  src: string,
  width: number,
  { version, copies }: Made,
): string {
  const steps = copies[src];
  if (!steps) return src;

  const step = steps.find((one) => one >= width);
  return `/_pictures/${step ?? "full"}${src.replace(/\.\w+$/, "")}.webp?v=${version}`;
}
