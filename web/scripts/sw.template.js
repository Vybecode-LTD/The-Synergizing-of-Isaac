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

/** The network first; with none, the stored shell. */
async function page(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const shell = await caches.match(SHELL, { cacheName: CACHE });
    if (shell) return shell;
    throw error;
  }
}

/** The store first; then the network, keeping a good answer for next time. */
async function file(request) {
  const kept = await caches.match(request, { cacheName: CACHE });
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // The AI read, synergy sending and the owner's inbox need the network, and the inbox must never be stored.
  if (url.pathname.startsWith("/api/") || url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return;
  event.respondWith(request.mode === "navigate" ? page(request) : file(request));
});
