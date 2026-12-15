// Makes the copies of the site's pictures that pages are sent: each picture
// in `public/` as WebP, at its own size and at every smaller step. It also
// writes down which steps each picture has, for `lib/site/picture-loader.ts`, and
// a version that changes when any picture does. The version goes in every
// copy's address, so a browser can keep a copy for good and still be sent a
// changed picture.
//
// The host would resize pictures as they are asked for, but its free plan
// resizes only so many a month, and past that a picture it has not resized
// before does not load at all. Copies made here are plain files.

import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SOURCES = path.resolve("public");
const COPIES = path.join(SOURCES, "_pictures");
const MADE = path.resolve("data/pictures.json");

/** The widths a copy is made at, where the picture is wider than that. */
const STEPS = [48, 96, 128, 256, 384, 640, 828, 1200, 1920];
const QUALITY = 85;
const KINDS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
/** How many pictures are worked on at once. */
const AT_ONCE = 8;

async function picturesIn(folder) {
  const found = [];

  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const at = path.join(folder, entry.name);

    if (entry.isDirectory()) {
      if (at !== COPIES) found.push(...(await picturesIn(at)));
    } else if (KINDS.has(path.extname(entry.name).toLowerCase())) {
      found.push(at);
    }
  }

  return found;
}

/** Whether a copy is there and at least as new as its picture. */
async function upToDate(copy, changed) {
  try {
    return (await stat(copy)).mtimeMs >= changed;
  } catch {
    return false;
  }
}

let written = 0;

async function copiesOf(file) {
  const address = `/${path.relative(SOURCES, file).split(path.sep).join("/")}`;
  const name = address.replace(/\.\w+$/, ".webp");
  const changed = (await stat(file)).mtimeMs;
  const { width } = await sharp(file).metadata();
  const steps = STEPS.filter((step) => step < width);

  for (const step of [...steps, "full"]) {
    const copy = path.join(COPIES, String(step), name);
    if (await upToDate(copy, changed)) continue;

    await mkdir(path.dirname(copy), { recursive: true });
    if (step === "full" && file.toLowerCase().endsWith(".webp")) {
      await copyFile(file, copy);
    } else {
      const picture =
        step === "full" ? sharp(file) : sharp(file).resize({ width: step });
      await picture.webp({ quality: QUALITY, effort: 5 }).toFile(copy);
    }
    written += 1;
  }

  return [address, steps];
}

const files = (await picturesIn(SOURCES)).sort();
const made = [];
const version = createHash("sha256");

for (let from = 0; from < files.length; from += AT_ONCE) {
  made.push(
    ...(await Promise.all(files.slice(from, from + AT_ONCE).map(copiesOf))),
  );
}

for (const [index, file] of files.entries()) {
  version.update(made[index][0]);
  version.update(await readFile(file));
}

// One picture a line, so that a change to the pictures reads as one in a diff.
const lines = made.map(
  ([address, steps]) =>
    `    ${JSON.stringify(address)}: ${JSON.stringify(steps)}`,
);
const list = `{\n  "version": "${version.digest("hex").slice(0, 10)}",\n  "copies": {\n${lines.join(",\n")}\n  }\n}\n`;
const before = await readFile(MADE, "utf8").catch(() => "");
if (list !== before) await writeFile(MADE, list);

console.log(
  `Pictures: ${files.length}, copies written: ${written}${list !== before ? ", data/pictures.json updated" : ""}`,
);
