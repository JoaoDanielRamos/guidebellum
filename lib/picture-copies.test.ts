import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { copyAddress, type Copies } from "./picture-copies.ts";

const copies: Copies = {
  "/units/crawler.png": [48, 96, 128, 256],
  "/tech/armor.png": [48, 96],
  "/ui/tick.png": [],
};

test("a picture is sent as the smallest copy that is wide enough", () => {
  assert.equal(
    copyAddress("/units/crawler.png", 48, copies),
    "/_pictures/48/units/crawler.webp",
  );
  assert.equal(
    copyAddress("/units/crawler.png", 64, copies),
    "/_pictures/96/units/crawler.webp",
  );
  assert.equal(
    copyAddress("/units/crawler.png", 256, copies),
    "/_pictures/256/units/crawler.webp",
  );
});

test("a place wider than every copy gets the picture at its own size", () => {
  assert.equal(
    copyAddress("/units/crawler.png", 384, copies),
    "/_pictures/full/units/crawler.webp",
  );
  assert.equal(
    copyAddress("/tech/armor.png", 3840, copies),
    "/_pictures/full/tech/armor.webp",
  );
  assert.equal(
    copyAddress("/ui/tick.png", 16, copies),
    "/_pictures/full/ui/tick.webp",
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

test("the list of copies names every picture, and no picture that is gone", () => {
  const made: Copies = JSON.parse(readFileSync("data/pictures.json", "utf8"));

  // After adding or removing a picture, run `node scripts/pictures.mjs`.
  assert.deepEqual(Object.keys(made).sort(), pictures().sort());
});

test("no copy is as wide as its picture or wider", () => {
  const made: Record<string, number[]> = JSON.parse(
    readFileSync("data/pictures.json", "utf8"),
  );

  for (const [address, steps] of Object.entries(made)) {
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
