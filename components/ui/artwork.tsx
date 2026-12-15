"use client";

import Image, { type ImageProps } from "next/image";

/** A picture with nothing of its own to show is not there until it comes in. */
const BARE = "data-pending:opacity-0 motion-safe:data-arrived:animate-arrive";

/** A band of light crosses a picture's box for as long as the box is empty. */
const BOXED =
  "data-pending:bg-linear-105 data-pending:from-transparent data-pending:from-35% data-pending:via-edge-bright/20 data-pending:to-transparent data-pending:to-65% data-pending:bg-size-[300%_100%] motion-safe:data-pending:animate-sweep";

/**
 * Marks a picture that is still on its way, and marks it again as it arrives.
 * One that was there before the page's script ran is left as it is.
 */
function watch(img: HTMLImageElement | null) {
  if (!img || img.complete || "pending" in img.dataset) return;

  const settle = () => {
    img.removeEventListener("load", settle);
    img.removeEventListener("error", settle);
    delete img.dataset.pending;
    img.dataset.arrived = "";
    // The mark goes once it has done its work, or a picture that is hidden
    // and shown again, as the filters do, would come in a second time. Where
    // nothing is to play, as on a picture in a box, it goes at once.
    if (getComputedStyle(img).animationName === "none") {
      delete img.dataset.arrived;
    }
  };

  img.dataset.pending = "";
  img.addEventListener("load", settle);
  img.addEventListener("error", settle);
  img.addEventListener("animationend", () => delete img.dataset.arrived, {
    once: true,
  });
}

type ArtworkProps = ImageProps & {
  /**
   * Set where the picture has a border or a fill of its own. They hold its
   * place while it is on its way.
   */
  boxed?: boolean;
};

/**
 * A picture from the game that does not pop in late. One that has yet to load
 * when it is shown fades in as it arrives, and one in a box leaves the box
 * standing in the meantime, with a light crossing it.
 */
export function Artwork({
  boxed = false,
  alt,
  className = "",
  ...props
}: ArtworkProps) {
  return (
    <Image
      {...props}
      alt={alt}
      ref={watch}
      className={`${boxed ? BOXED : BARE} ${className}`}
    />
  );
}
