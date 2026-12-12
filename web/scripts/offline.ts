// The installable offline app (dev plans/contracts/offline-app.md): what the build adds to dist/ so the site
// installs to a home screen and works with no signal. The `offlineApp` plugin in vite.config.ts calls
// `writeOffline` once the build has written everything else.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Folders whose every file the worker keeps, and the single files it keeps beside them. */
const KEPT_FOLDERS = ["assets/", "sprites/", "icons/"];
const KEPT_FILES = new Set(["favicon.svg", "theme.js", "manifest.webmanifest"]);
/** The owner's inbox needs the network anyway; its chunk is not worth a visitor's storage. */
const INBOX = /^assets\/AdminPage-[^/]+$/;

/** What the worker stores at install, as /-rooted paths, sorted. `files` are paths inside dist/. */
export function precacheList(files: readonly string[]): string[] {
  return files
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => (KEPT_FOLDERS.some((folder) => file.startsWith(folder)) || KEPT_FILES.has(file)) && !INBOX.test(file))
    .sort()
    .map((file) => `/${file}`);
}

/** Twelve hex characters that change when any stored file changes: its path or one byte of it. */
export function cacheVersion(entries: readonly { path: string; hash: string }[]): string {
  const sum = createHash("sha256");
  for (const { path: file, hash } of [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
    sum.update(`${file}\0${hash}\n`);
  }
  return sum.digest("hex").slice(0, 12);
}

/** The light canvas colour, from index.html's light theme-color tag: the one place it is written for the head. */
export function canvasColor(indexHtml: string): string {
  for (const [tag] of indexHtml.matchAll(/<meta\b[^>]*>/gi)) {
    if (/\sname="theme-color"/i.test(tag) && /\sdata-theme-color="light"/i.test(tag)) {
      const colour = tag.match(/\scontent="([^"]+)"/i)?.[1];
      if (colour) return colour;
    }
  }
  throw new Error("index.html has no light theme-color tag");
}

export interface SiteName {
  domain: string;
  tagline: string;
}

export const ICONS = [
  { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
] as const;

/** The web app manifest: the name from web/src/site.ts (CLAUDE.md rule 6), the colour from index.html. */
export function webManifest(site: SiteName, canvas: string) {
  return {
    name: `${site.domain}: ${site.tagline}`,
    short_name: site.domain,
    description: site.tagline,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: canvas,
    theme_color: canvas,
    icons: ICONS,
  };
}

/** The worker: its version and list first, then the template as written. */
export function renderWorker(template: string, version: string, precache: readonly string[]): string {
  return `const VERSION = ${JSON.stringify(version)};\nconst PRECACHE = ${JSON.stringify(precache, null, 2)};\n\n${template}`;
}

/** Every file under `dir`, as paths inside it with forward slashes. */
function listFiles(dir: string, prefix = ""): string[] {
  return readdirSync(path.join(dir, prefix), { withFileTypes: true }).flatMap((entry) => {
    const inside = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? listFiles(dir, inside) : [inside];
  });
}

const TEMPLATE = new URL("./sw.template.js", import.meta.url);

/**
 * Writes manifest.webmanifest and sw.js into a finished build. Returns what the worker will store. The
 * version follows the worker's own code as well as every stored file, so a new worker starts a clean store.
 */
export function writeOffline(
  dist: string,
  site: SiteName,
  template: string = readFileSync(TEMPLATE, "utf-8"),
): { version: string; precache: string[] } {
  const canvas = canvasColor(readFileSync(path.join(dist, "index.html"), "utf-8"));
  writeFileSync(path.join(dist, "manifest.webmanifest"), `${JSON.stringify(webManifest(site, canvas), null, 2)}\n`);
  const precache = precacheList(listFiles(dist));
  const sha = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
  const version = cacheVersion([
    { path: "/sw.js", hash: sha(template) },
    ...precache.map((file) => ({ path: file, hash: sha(readFileSync(path.join(dist, file.slice(1)))) })),
  ]);
  writeFileSync(path.join(dist, "sw.js"), renderWorker(template, version, precache));
  return { version, precache };
}
