// What is on the sheet of the site's own pictures, and in what order: a folder of data/sprites/own after the
// other. build-sprites.mjs packs it so, and OWN_CELLS in src/components/Sprite.tsx reads it so
// (own-sheet.test.mjs holds them together).
import { readFile } from "node:fs/promises";
import path from "node:path";

/** Each picture's folder and name, "cards/the-fool", in the sheet's order. */
export async function ownPictures(dataDir, { pictures, emblems }) {
  const slugs = async (file, list = (json) => json) =>
    list(JSON.parse(await readFile(path.join(dataDir, file), "utf8"))).map(({ slug }) => slug);
  const folders = {
    pictures,
    emblems,
    cards: await slugs("cards.json"),
    pills: await slugs("pills.json"),
    rooms: await slugs("guide-index.json", ({ rooms }) => rooms),
    challenges: await slugs("guide-index.json", ({ challenges }) => challenges),
  };
  return Object.entries(folders).flatMap(([folder, names]) => names.map((name) => `${folder}/${name}`));
}
