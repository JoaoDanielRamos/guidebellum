import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { copyAddress, type Made } from "./picture-copies.ts";

const copies: Made = {
  version: "1a2b",
  copies: {
    "/units/crawler.png": [48, 96, 128, 256],
    "/tech/armor.png": [48, 96],
    "/ui/tick.png": [],
  },
};

test("a picture is sent as the smallest copy that is wide enough", () => {
  assert.equal(
    copyAddress("/units/crawler.png", 48, copies),
    "/_pictures/48/units/crawler.webp?v=1a2b",
  );
  assert.equal(
    copyAddress("/units/crawler.png", 64, copies),
    "/_pictures/96/units/crawler.webp?v=1a2b",
  );
  assert.equal(
    copyAddress("/units/crawler.png", 256, copies),
    "/_pictures/256/units/crawler.webp?v=1a2b",
  );
});

test("a place wider than every copy gets the picture at its own size", () => {
  assert.equal(
    copyAddress("/units/crawler.png", 384, copies),
    "/_pictures/full/units/crawler.webp?v=1a2b",
  );
  assert.equal(
    copyAddress("/tech/armor.png", 3840, copies),
    "/_pictures/full/tech/armor.webp?v=1a2b",
  );
  assert.equal(
    copyAddress("/ui/tick.png", 16, copies),
    "/_pictures/full/ui/tick.webp?v=1a2b",
  );
});

test("a picture with no copies is sent from where it is", () => {
  assert.equal(copyAddress("/site/mark.svg", 64, copies), "/site/mark.svg");
  assert.equal(
    copyAddress("https://example.test/a.png", 64, copies),
    "https://example.test/a.png",
  );
});

/** Every picture under `public/` that copies are made of, by its address. */
function pictures(folder = "public"): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const at = `${folder}/${entry.name}`;
    if (entry.isDirectory())
      return at === "public/_pictures" ? [] : pictures(at);

    return /\.(png|jpe?g|webp)$/i.test(entry.name)
      ? [at.slice("public".length)]
      : [];
  });
}

const made: { version: string; copies: Record<string, number[]> } = JSON.parse(
  readFileSync("data/pictures.json", "utf8"),
);

test("the list of copies names every picture, and no picture that is gone", () => {
  // After adding or removing a picture, run `node scripts/pictures.mjs`.
  assert.deepEqual(Object.keys(made.copies).sort(), pictures().sort());
});

test("the version is the one of the pictures as they are", () => {
  const version = createHash("sha256");
  for (const address of pictures().sort()) {
    version.update(address);
    version.update(readFileSync(`public${address}`));
  }

  // After changing a picture, run `node scripts/pictures.mjs`. A browser
  // keeps a copy until the version changes.
  assert.equal(made.version, version.digest("hex").slice(0, 10));
});

test("no copy is as wide as its picture or wider", () => {
  for (const [address, steps] of Object.entries(made.copies)) {
    assert.ok(existsSync(`public${address}`), address);
    if (!address.endsWith(".png")) continue;

    // A PNG says how wide it is in its first bytes.
    const width = readFileSync(`public${address}`).readUInt32BE(16);
    assert.ok(
      steps.every((step) => step < width),
      `${address} is ${width} wide`,
    );
  }
});
