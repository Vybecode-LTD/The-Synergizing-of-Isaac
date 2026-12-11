// Draws the home-screen icons the web app manifest names (scripts/offline.ts, ICONS) from public/favicon.svg,
// the mascot on its 32px grid. Output: public/icons/ (git-ignored; rebuilt before `dev` and `build`).
// The plain icons keep the mascot's transparent ground; the maskable one sits it inside the safe zone
// (the middle 80%) on the light canvas colour from index.html, since a launcher may crop to a circle.
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const svg = await readFile(path.resolve(here, "../public/favicon.svg"));
const html = await readFile(path.resolve(here, "../index.html"), "utf8");
const outDir = path.resolve(here, "../public/icons");
await mkdir(outDir, { recursive: true });

const canvas = [...html.matchAll(/<meta\b[^>]*>/gi)]
  .map(([tag]) => tag)
  .find((tag) => /name="theme-color"/i.test(tag) && /data-theme-color="light"/i.test(tag))
  ?.match(/content="([^"]+)"/i)?.[1];
if (!canvas) throw new Error("index.html has no light theme-color tag");

/** The mascot at `size` px: the SVG drawn at the density that makes its 32px grid exactly `size`. */
const mascot = (size) => sharp(svg, { density: (72 * size) / 32 }).resize(size, size, { kernel: "nearest" }).png();

await mascot(192).toFile(path.join(outDir, "icon-192.png"));
await mascot(512).toFile(path.join(outDir, "icon-512.png"));

// Maskable: 320px of mascot (a 10x grid) in the middle of 512, inside the 80% safe circle.
const inner = await mascot(320).toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: canvas } })
  .composite([{ input: inner, left: 96, top: 96 }])
  .png()
  .toFile(path.join(outDir, "maskable-512.png"));

// iOS draws its own rounded corners on an opaque square: 140px of mascot on the canvas, in 180.
const apple = await mascot(140).toBuffer();
await sharp({ create: { width: 180, height: 180, channels: 4, background: canvas } })
  .composite([{ input: apple, left: 20, top: 20 }])
  .flatten({ background: canvas })
  .png()
  .toFile(path.join(outDir, "apple-touch-icon.png"));

console.log(`icons: 4 written to public/icons on ${canvas}`);
