// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { SITE } from "../src/site";
import { ICONS, cacheVersion, canvasColor, precacheList, renderWorker, webManifest, writeOffline } from "./offline";

const INDEX = readFileSync(new URL("../index.html", import.meta.url), "utf-8");

describe("precacheList", () => {
  it("keeps the app's files, the sprites, the icons and the few files the pages need", () => {
    const list = precacheList([
      "index.html",
      "sw.js",
      "og.png",
      "analytics.js",
      "robots.txt",
      "favicon.svg",
      "theme.js",
      "manifest.webmanifest",
      "assets/index-a1.js",
      "assets/data-b2.js",
      "assets/index-c3.css",
      "assets/figtree-d4.woff2",
      "assets/AdminPage-e5.js",
      "assets/AdminPage-e5.css",
      "assets/items-a1.webp",
      "sprites\\characters\\isaac.png",
      "icons/icon-192.png",
    ]);
    expect(list).toEqual([
      "/assets/data-b2.js",
      "/assets/figtree-d4.woff2",
      "/assets/index-a1.js",
      "/assets/index-c3.css",
      "/assets/items-a1.webp",
      "/favicon.svg",
      "/icons/icon-192.png",
      "/manifest.webmanifest",
      "/sprites/characters/isaac.png",
      "/theme.js",
    ]);
  });
});

describe("cacheVersion", () => {
  const entries = [
    { path: "/assets/index-a1.js", hash: "aaa" },
    { path: "/assets/items-a1.webp", hash: "bbb" },
  ];

  it("is twelve hex characters, the same for the same files in any order", () => {
    const version = cacheVersion(entries);
    expect(version).toMatch(/^[0-9a-f]{12}$/);
    expect(cacheVersion([...entries].reverse())).toBe(version);
  });

  it("changes when a file's content or name changes, or one is added", () => {
    const version = cacheVersion(entries);
    expect(cacheVersion([entries[0]!, { path: "/assets/items-a1.webp", hash: "bbc" }])).not.toBe(version);
    expect(cacheVersion([entries[0]!, { path: "/assets/trinkets-a1.webp", hash: "bbb" }])).not.toBe(version);
    expect(cacheVersion([...entries, { path: "/theme.js", hash: "ccc" }])).not.toBe(version);
  });
});

describe("the manifest", () => {
  it("takes the light canvas colour from index.html's own theme-color tag", () => {
    expect(canvasColor(INDEX)).toBe(INDEX.match(/content="(#[0-9a-f]+)"[^>]*data-theme-color="light"/i)![1]);
    expect(canvasColor('<meta data-theme-color="light" content="#123456" name="theme-color">')).toBe("#123456");
    expect(() => canvasColor('<meta name="theme-color" content="#000" data-theme-color="dark">')).toThrow(/no light/);
  });

  it("names the site from site.ts and opens the builder on its own", () => {
    const manifest = webManifest(SITE, "#eef1f8");
    expect(manifest).toMatchObject({
      name: `${SITE.domain}: ${SITE.tagline}`,
      short_name: SITE.domain,
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#eef1f8",
      theme_color: "#eef1f8",
    });
    expect(manifest.icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
  });

  it("puts the version and the list above the worker's own code", () => {
    const worker = renderWorker("self.x = 1;", "abc123abc123", ["/a.js"]);
    expect(worker.startsWith('const VERSION = "abc123abc123";\nconst PRECACHE = [\n  "/a.js"\n];\n')).toBe(true);
    expect(worker.endsWith("self.x = 1;")).toBe(true);
  });
});

describe("writeOffline", () => {
  const made: string[] = [];
  afterEach(() => {
    for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  function fakeDist(): string {
    const dist = mkdtempSync(path.join(os.tmpdir(), "offline-"));
    made.push(dist);
    for (const folder of ["assets", "sprites/characters", "icons"]) mkdirSync(path.join(dist, folder), { recursive: true });
    writeFileSync(path.join(dist, "index.html"), INDEX);
    writeFileSync(path.join(dist, "assets", "index-a1.js"), "app");
    writeFileSync(path.join(dist, "sprites", "characters", "isaac.png"), "png");
    writeFileSync(path.join(dist, "og.png"), "share card");
    for (const icon of ICONS) writeFileSync(path.join(dist, icon.src.slice(1)), "icon");
    return dist;
  }

  it("writes the manifest and a worker that stores every kept file, the manifest among them", () => {
    const dist = fakeDist();
    const { version, precache } = writeOffline(dist, SITE);
    const manifest = JSON.parse(readFileSync(path.join(dist, "manifest.webmanifest"), "utf-8"));
    expect(manifest.short_name).toBe(SITE.domain);
    expect(precache).toContain("/manifest.webmanifest");
    expect(precache).toContain("/sprites/characters/isaac.png");
    expect(precache).not.toContain("/og.png");
    const worker = readFileSync(path.join(dist, "sw.js"), "utf-8");
    expect(worker).toContain(`const VERSION = "${version}";`);
    expect(worker).toContain('self.addEventListener("fetch"');
  });

  it("gives a new version when one stored byte changes, and the same one when only a left-out file does", () => {
    const dist = fakeDist();
    const first = writeOffline(dist, SITE).version;
    writeFileSync(path.join(dist, "og.png"), "a new share card");
    expect(writeOffline(dist, SITE).version).toBe(first);
    writeFileSync(path.join(dist, "assets", "index-a1.js"), "apq");
    expect(writeOffline(dist, SITE).version).not.toBe(first);
  });

  it("gives a new version when the worker's own code changes, so a new worker starts from a clean store", () => {
    const dist = fakeDist();
    const first = writeOffline(dist, SITE).version;
    expect(writeOffline(dist, SITE, "self.changed = true;").version).not.toBe(first);
    expect(readFileSync(path.join(dist, "sw.js"), "utf-8").endsWith("self.changed = true;")).toBe(true);
  });
});
