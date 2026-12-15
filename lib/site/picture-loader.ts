"use client";

import made from "../../data/pictures.json";
import { copyAddress } from "./picture-copies.ts";

/**
 * Sends a picture as one of the copies made of it when the site is built, in
 * place of having the host resize it. See `scripts/pictures.mjs`.
 */
export default function pictureLoader({
  src,
  width,
}: {
  src: string;
  width: number;
}): string {
  return copyAddress(src, width, made);
}
