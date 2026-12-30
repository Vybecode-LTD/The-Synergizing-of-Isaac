// The sheet is packed by one file and read by another: the same pictures, in the same order, and each one drawn.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import spriteConfig from "../sprite-config.json";
import { OWN_CELLS } from "../src/components/Sprite";
import { ownPictures } from "./own-sheet.mjs";

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../data");

it("packs the site's own pictures where the app looks for them, and has a file for each", async () => {
  const packed = await ownPictures(dataDir, spriteConfig);
  expect(packed).toEqual([...OWN_CELLS.keys()]);
  expect(packed.filter((name) => !existsSync(path.join(dataDir, "sprites", "own", `${name}.png`)))).toEqual([]);
});
