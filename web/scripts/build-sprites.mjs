// Packs data/sprites/{items,trinkets}/NNN.png into one lossless WebP sheet each,
// in the same order as data/items.json and data/trinkets.json, so a sprite's
// position is just its index in the list (see src/components/Sprite.tsx).
// The site's own pictures (data/sprites/own) make a third sheet, in the order own-sheet.mjs gives. The bosses'
// badge there is a drawing with words on it, so it is copied as it is.
// Output, git-ignored and rebuilt before `dev` and `build`: the sheets in src/assets/sprites/, where the build
// names each after its content (see src/styles/components/sprite.css), and the badge, portraits and mod pictures in
// public/sprites/, which keep their names.
import { mkdir, readFile, copyFile, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";
import { ownPictures } from "./own-sheet.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, "../../data");
const outDir = path.resolve(here, "../public/sprites");
const sheetDir = path.resolve(here, "../src/assets/sprites");
const spriteConfig = JSON.parse(await readFile(path.resolve(here, "../sprite-config.json"), "utf8"));
const { cell, columns } = spriteConfig;

/** The source sprites are 64px: the game's 32px art doubled. Halve them back, and prove it loses nothing. */
async function loadCell(file) {
  const src = sharp(file).ensureAlpha();
  const { data: big, info } = await src.raw().toBuffer({ resolveWithObject: true });
  if (info.width !== cell * 2 || info.height !== cell * 2) {
    throw new Error(`${file}: expected ${cell * 2}px, got ${info.width}x${info.height}`);
  }
  const small = Buffer.alloc(cell * cell * 4);
  let lossy = false;
  for (let y = 0; y < cell; y++) {
    for (let x = 0; x < cell; x++) {
      const at = (px, py) => (py * info.width + px) * 4;
      const a = at(x * 2, y * 2);
      for (const b of [at(x * 2 + 1, y * 2), at(x * 2, y * 2 + 1), at(x * 2 + 1, y * 2 + 1)]) {
        if (big[a + 3] === 0 && big[b + 3] === 0) continue;
        if (big.compare(big, b, b + 4, a, a + 4) !== 0) lossy = true;
      }
      big.copy(small, (y * cell + x) * 4, a, a + 4);
    }
  }
  return { small, lossy };
}

const readJson = async (name) => JSON.parse(await readFile(path.join(dataDir, name), "utf8"));

/** The records of data/<kind>.json, each with its sprite's file name. */
async function records(kind) {
  return (await readJson(`${kind}.json`)).map(({ id, name }) => ({ name, file: `${String(id).padStart(3, "0")}.png` }));
}

async function sheet(kind, records) {
  const rows = Math.ceil(records.length / columns);
  const composites = [];
  const notDoubled = [];
  for (const [index, record] of records.entries()) {
    const file = path.join(dataDir, "sprites", kind, record.file);
    const { small, lossy } = await loadCell(file);
    if (lossy) notDoubled.push(record.name);
    composites.push({
      input: small,
      raw: { width: cell, height: cell, channels: 4 },
      left: (index % columns) * cell,
      top: Math.floor(index / columns) * cell,
    });
  }
  const target = path.join(sheetDir, `${kind}.webp`);
  await sharp({
    create: { width: columns * cell, height: rows * cell, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(composites)
    .webp({ lossless: true, effort: 6 })
    .toFile(target);
  return { kind, count: records.length, notDoubled };
}

await mkdir(outDir, { recursive: true });
await mkdir(sheetDir, { recursive: true });
// The sheets were in public/sprites/ until December 2026. One left there would still be built and stored offline.
for (const old of (await readdir(outDir)).filter((file) => file.endsWith(".webp"))) await rm(path.join(outDir, old));
const own = (await ownPictures(dataDir, spriteConfig)).map((name) => ({ name, file: `${name}.png` }));
await copyFile(path.join(dataDir, "sprites/own/boss-badge.svg"), path.join(outDir, "boss-badge.svg"));
const results = [
  await sheet("items", await records("items")),
  await sheet("trinkets", await records("trinkets")),
  await sheet("own", own),
];
/** Pictures that are shown whole, one file each. Returns how many. */
async function copyPictures(kind) {
  await mkdir(path.join(outDir, kind), { recursive: true });
  const files = await readdir(path.join(dataDir, "sprites", kind));
  for (const file of files) await copyFile(path.join(dataDir, "sprites", kind, file), path.join(outDir, kind, file));
  return files.length;
}
const portraits = await copyPictures("characters");
const mods = await copyPictures("mods");
for (const r of results) {
  const note = r.notDoubled.length ? `; ${r.notDoubled.length} were not clean 2x art (sampled top-left)` : "";
  console.log(`sprites: ${r.kind} ${r.count} cells${note}`);
}
console.log(`sprites: ${portraits} character portraits, ${mods} mod pictures`);
