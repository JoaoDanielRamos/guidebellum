import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BODY, DISPLAY } from "@/components/board/picture/typefaces";

/**
 * The typefaces of the picture, read once. The drawing takes TTF and not the
 * WOFF2 the pages use, so these are the same faces in that form.
 */
export const fonts = Promise.all(
  (
    [
      [DISPLAY, "Xolonium-Regular.ttf", 400],
      [DISPLAY, "Xolonium-Bold.ttf", 700],
      [BODY, "BarlowCondensed-Medium.ttf", 500],
      [BODY, "BarlowCondensed-SemiBold.ttf", 600],
    ] as const
  ).map(async ([name, file, weight]) => ({
    name,
    data: await readFile(join(process.cwd(), "app/fonts", file)),
    weight,
    style: "normal" as const,
  })),
);

const pictures = new Map<string, Promise<string>>();

/**
 * One of the site's own pictures as an address that holds the picture
 * itself, which is how the drawing takes one. `path` is from the `public`
 * folder, or from the project's own where it starts with `app/`. Each is
 * read once and kept.
 */
export function picture(path: string): Promise<string> {
  let made = pictures.get(path);

  if (!made) {
    // The build is told not to follow this path. It could be any file, so
    // the build would send the whole project along with the route. The
    // files it does need are named in `next.config.ts`.
    const file = join(
      /* turbopackIgnore: true */ process.cwd(),
      path.startsWith("app/") ? "" : "public",
      path,
    );
    const type = path.endsWith(".svg") ? "image/svg+xml" : "image/png";

    made = readFile(file).then(
      (bytes) => `data:${type};base64,${bytes.toString("base64")}`,
    );
    pictures.set(path, made);
  }

  return made;
}
