// @vitest-environment node
// The worker the build writes (scripts/sw.template.js under its VERSION and PRECACHE), run in a fake service
// worker world: a store of caches, a network that can be cut, and the events a browser sends.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { renderWorker } from "./offline";

const ORIGIN = "https://isaac.toys";
const TEMPLATE = readFileSync(new URL("./sw.template.js", import.meta.url), "utf-8");
const PRECACHE = ["/assets/index-a1.js", "/sprites/items.webp"];

interface FakeResponse {
  body: string;
  ok: boolean;
  type: string;
  clone: () => FakeResponse;
}
const respond = (body: string, { ok = true, type = "basic" } = {}): FakeResponse => ({
  body,
  ok,
  type,
  clone: () => respond(body, { ok, type }),
});

class FakeRequest {
  url: string;
  method: string;
  mode: string;
  cache?: string;
  constructor(url: string, init: { method?: string; mode?: string; cache?: string } = {}) {
    this.url = new URL(url, ORIGIN).href;
    this.method = init.method ?? "GET";
    this.mode = init.mode ?? "cors";
    this.cache = init.cache;
  }
}
const keyOf = (request: string | FakeRequest) => (typeof request === "string" ? new URL(request, ORIGIN).href : request.url);

/** A worker set loose in a world with `network` as its fetch, and `version` as its build. */
function world(version = "v2", seed: Record<string, Record<string, string>> = {}) {
  const stores = new Map<string, Map<string, FakeResponse>>(
    Object.entries(seed).map(([name, files]) => [
      name,
      new Map(Object.entries(files).map(([url, body]) => [keyOf(url), respond(body)])),
    ]),
  );
  const online = { value: true };
  const fetched: FakeRequest[] = [];
  const network = vi.fn(async (request: FakeRequest) => {
    fetched.push(request);
    if (!online.value) throw new TypeError("Failed to fetch");
    const path = new URL(request.url).pathname;
    return path === "/missing.js" ? respond("not found", { ok: false }) : respond(`network ${path}`);
  });
  const store = (name: string) => stores.get(name) ?? stores.set(name, new Map()).get(name)!;
  const caches = {
    open: async (name: string) => ({
      addAll: async (requests: FakeRequest[]) => {
        for (const request of requests) store(name).set(request.url, await network(request));
      },
      put: async (request: FakeRequest, response: FakeResponse) => void store(name).set(request.url, response),
    }),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (request: string | FakeRequest, options: { cacheName?: string } = {}) =>
      (options.cacheName ? [stores.get(options.cacheName)] : [...stores.values()])
        .map((files) => files?.get(keyOf(request)))
        .find(Boolean),
  };
  const handlers = new Map<string, (event: object) => void>();
  const self = {
    addEventListener: (type: string, handler: (event: object) => void) => handlers.set(type, handler),
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
    location: new URL(`${ORIGIN}/sw.js`),
  };
  new Function("self", "caches", "fetch", "Request", renderWorker(TEMPLATE, version, PRECACHE))(
    self,
    caches,
    network,
    FakeRequest,
  );

  const lifecycle = async (type: "install" | "activate") => {
    let done: Promise<unknown> = Promise.resolve();
    handlers.get(type)!({ waitUntil: (promise: Promise<unknown>) => (done = promise) });
    await done;
  };
  /** The answer the worker gives, or null when it leaves the request to the browser. */
  const request = async (url: string, init: { method?: string; mode?: string } = {}): Promise<FakeResponse | null> => {
    const given: { answer: Promise<FakeResponse> | null } = { answer: null };
    handlers.get("fetch")!({
      request: new FakeRequest(url, init),
      respondWith: (promise: Promise<FakeResponse>) => (given.answer = promise),
    });
    return given.answer === null ? null : await given.answer;
  };
  return { stores, online, fetched, network, self, lifecycle, request };
}

describe("the offline worker", () => {
  it("stores the shell and every listed file at install, past the HTTP cache, then takes over at once", async () => {
    const w = world();
    await w.lifecycle("install");
    expect([...w.stores.get("isaac-toys-v2")!.keys()]).toEqual([
      `${ORIGIN}/`,
      `${ORIGIN}/assets/index-a1.js`,
      `${ORIGIN}/sprites/items.webp`,
    ]);
    expect(w.fetched.every((r) => r.cache === "reload")).toBe(true);
    expect(w.self.skipWaiting).toHaveBeenCalled();
  });

  it("drops an older build's cache when it activates, and nothing that isn't its own", async () => {
    const w = world("v2", { "isaac-toys-v1": { "/": "old" }, "isaac-toys-v2": {}, "someone-else": {} });
    await w.lifecycle("activate");
    expect([...w.stores.keys()].sort()).toEqual(["isaac-toys-v2", "someone-else"]);
    expect(w.self.clients.claim).toHaveBeenCalled();
  });

  it("opens a page from the network when there is one, and from the stored shell when there isn't", async () => {
    const w = world();
    await w.lifecycle("install");
    expect((await w.request("/items/brimstone", { mode: "navigate" }))!.body).toBe("network /items/brimstone");
    w.online.value = false;
    expect((await w.request("/items/brimstone", { mode: "navigate" }))!.body).toBe("network /");
    expect((await w.request("/?i=118.38", { mode: "navigate" }))!.body).toBe("network /");
  });

  it("fails a page with no network and no shell, as the browser would", async () => {
    const w = world();
    w.online.value = false;
    await expect(w.request("/items/brimstone", { mode: "navigate" })).rejects.toThrow(/Failed to fetch/);
  });

  it("answers a stored file from the store, with no network at all", async () => {
    const w = world();
    await w.lifecycle("install");
    w.online.value = false;
    w.network.mockClear();
    expect((await w.request("/sprites/items.webp"))!.body).toBe("network /sprites/items.webp");
    expect(w.network).not.toHaveBeenCalled();
  });

  it("keeps a good new file for next time, and never a failed one or an older build's", async () => {
    const w = world("v2", { "isaac-toys-v1": { "/assets/old.js": "old build" } });
    expect((await w.request("/assets/new-b2.js"))!.body).toBe("network /assets/new-b2.js");
    expect((await w.request("/missing.js"))!.ok).toBe(false);
    expect((await w.request("/assets/old.js"))!.body).toBe("network /assets/old.js");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect([...w.stores.get("isaac-toys-v2")!.keys()].sort()).toEqual([
      `${ORIGIN}/assets/new-b2.js`,
      `${ORIGIN}/assets/old.js`,
    ]);
  });

  it("leaves the API, the owner's inbox, other sites and anything but a GET to the browser", async () => {
    const w = world();
    expect(await w.request("/api/analyze")).toBeNull();
    expect(await w.request("/api/community")).toBeNull();
    expect(await w.request("/admin", { mode: "navigate" })).toBeNull();
    expect(await w.request("/admin/inbox")).toBeNull();
    expect(await w.request("https://www.googletagmanager.com/gtm.js")).toBeNull();
    expect(await w.request("/assets/index-a1.js", { method: "POST" })).toBeNull();
    // A page whose name only starts like the inbox's is still a page.
    expect(await w.request("/administrator", { mode: "navigate" })).not.toBeNull();
  });
});
