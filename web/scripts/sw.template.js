// isaac.toys's service worker (dev plans/contracts/offline-app.md). The build writes `VERSION` and `PRECACHE`
// above this comment (scripts/offline.ts): the version changes with any stored file, so a deploy, a weekly
// fold included, reaches an installed copy the next time it is online.
/* global VERSION, PRECACHE */

const PREFIX = "isaac-toys-";
const CACHE = PREFIX + VERSION;
/** The server's own page for "/", kept as the shell an offline visit opens: the app draws any page in it. */
const SHELL = "/";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([SHELL, ...PRECACHE].map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/** Whether a response is worth keeping: a whole answer from this site. */
const good = (response) => response.ok && response.type === "basic";

/**
 * The shell, kept as fresh as the last online visit: every page carries the live Community synergies, so
 * an offline visit shows the list as last seen, not as it was at install. The server draws "/" the same
 * whatever build the address holds, so a builder visit is the shell itself; any other page fetches it.
 */
async function refreshShell(request, response) {
  try {
    const fresh = new URL(request.url).pathname === SHELL ? response : await fetch(SHELL);
    if (good(fresh)) await (await caches.open(CACHE)).put(SHELL, fresh);
  } catch {
    // No network for the shell: the one already stored stays.
  }
}

/** The network first, refreshing the stored shell; with no network, the stored shell. */
async function page(event) {
  const { request } = event;
  let response;
  try {
    response = await fetch(request);
  } catch (error) {
    const shell = await caches.match(SHELL, { cacheName: CACHE });
    if (shell) return shell;
    throw error;
  }
  if (good(response)) event.waitUntil(refreshShell(request, response.clone()));
  return response;
}

/** The store first; then the network, keeping a good answer for next time. */
async function file(event) {
  const { request } = event;
  const kept = await caches.match(request, { cacheName: CACHE });
  if (kept) return kept;
  const response = await fetch(request);
  if (good(response)) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // A mod's zip is the visitor's to keep: stored here, it would also hand out an old one after an update.
  if (url.pathname.startsWith("/downloads/")) return;
  // The AI read, synergy sending and the owner's inbox need the network, and the inbox must never be stored.
  if (url.pathname.startsWith("/api/") || url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return;
  event.respondWith(request.mode === "navigate" ? page(event) : file(event));
});
