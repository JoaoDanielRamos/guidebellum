/** Which widths each of the site's pictures has a smaller copy at, by its address. */
export type Copies = Record<string, number[] | undefined>;

/**
 * Where the copy of a picture stands that is wide enough for a place of this
 * width: the smallest one that is, or the copy at the picture's own size. A
 * picture the site has no copies of is sent from where it is.
 */
export function copyAddress(
  src: string,
  width: number,
  copies: Copies,
): string {
  const steps = copies[src];
  if (!steps) return src;

  const step = steps.find((one) => one >= width);
  return `/_pictures/${step ?? "full"}${src.replace(/\.\w+$/, "")}.webp`;
}
