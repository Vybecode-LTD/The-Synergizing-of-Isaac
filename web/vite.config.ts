import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { writeOffline } from "./scripts/offline";
import { SITE } from "./src/site";

const data = fileURLToPath(new URL("../data", import.meta.url));
const dataPrefix = `${data.replaceAll("\\", "/").toLowerCase()}/`;
const inData = (id: string) => id.endsWith(".json") && id.replaceAll("\\", "/").toLowerCase().startsWith(dataPrefix);
const isFile = (id: string, name: string) => inData(id) && id.replaceAll("\\", "/").toLowerCase().endsWith(`/${name}`);
/**
 * The game's own descriptions (dev plans/contracts/game-descriptions.md), the strategies (strategies.md), the
 * guides (guides.md) and what the mods' pages say (mods.md): loaded on demand, so each in a chunk of its own.
 * With them the data chunk would pass 500 kB, and the builder opens without them.
 */
const isDetails = (id: string) => isFile(id, "details.json");
const isStrategies = (id: string) => isFile(id, "strategies.json");
const isGuides = (id: string) => isFile(id, "guides.json");
const isMods = (id: string) => isFile(id, "mods.json");
/** A JSON file from the repository's data/ folder that every page needs, however the bundler spells the path. */
const isGameData = (id: string) =>
  inData(id) && !isDetails(id) && !isStrategies(id) && !isGuides(id) && !isMods(id);

const repo = fileURLToPath(new URL("..", import.meta.url));
/**
 * Writes which source files each built chunk holds, as paths from the repository root, for
 * `npm run bundle:check` (scripts/check-bundle.mjs, whose REPORT names the same file). It goes beside
 * the build tools' caches, never into dist/, so the site does not serve it.
 */
function chunkReport(): Plugin {
  const file = fileURLToPath(new URL("./node_modules/.cache/isaac-toys/chunks.json", import.meta.url));
  const fromRepo = (id: string) => (path.isAbsolute(id) ? path.relative(repo, id).replaceAll("\\", "/") : id);
  return {
    name: "isaac-toys:chunk-report",
    apply: "build",
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).flatMap((out) =>
        out.type === "chunk" ? [{ file: out.fileName, modules: out.moduleIds.map(fromRepo).sort() }] : [],
      );
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, `${JSON.stringify(chunks, null, 2)}\n`);
    },
  };
}

/**
 * The installable offline app (dev plans/contracts/offline-app.md): once the build has written everything,
 * the manifest and the service worker, whose version follows every file it stores.
 */
function offlineApp(): Plugin {
  let outDir = "";
  return {
    name: "isaac-toys:offline-app",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const { version, precache } = writeOffline(outDir, SITE);
      this.info(`offline worker ${version}: ${precache.length} files stored at install`);
    },
  };
}

// The API runs on 8001 locally: Windows reserves 8000 on the owner's machine.
const api = process.env.VITE_API_PROXY ?? "http://127.0.0.1:8001";

export default defineConfig({
  plugins: [react(), chunkReport(), offlineApp()],
  resolve: {
    alias: { "@data": data },
  },
  server: {
    // 5173 is usually taken by another project on this machine.
    port: 5273,
    strictPort: true,
    fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] },
    proxy: { "/api": api, "/downloads": api },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    rolldownOptions: {
      output: {
        // The game data and the libraries change less often than the app, so each gets a chunk of its own:
        // the browser keeps them across a deploy that leaves them alone, loads all three at once, and no
        // file passes Vite's 500 kB warning. `npm run bundle:check` holds this in CI.
        codeSplitting: {
          groups: [
            { name: "data", test: isGameData },
            { name: "details", test: isDetails },
            { name: "strategies", test: isStrategies },
            { name: "guides", test: isGuides },
            { name: "mods", test: isMods },
            { name: "vendor", test: /[\\/]node_modules[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    // The item list is 719 tiles, which takes jsdom about four seconds under coverage on a slow machine.
    testTimeout: 15_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/main.tsx", "src/test/**", "src/**/*.d.ts"],
      reporter: ["text-summary", "json-summary"],
      // The pull-request gate, the same floor the API's pytest run enforces.
      thresholds: { lines: 85 },
    },
  },
});
