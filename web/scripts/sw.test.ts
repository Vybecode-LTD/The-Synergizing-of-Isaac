// @vitest-environment node
// The worker the build writes (scripts/sw.template.js under its VERSION and PRECACHE), run in a fake service
// worker world: a store of caches, a network that can be cut, and the events a browser sends.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { renderWorker } from "./offline";

const ORIGIN = "https://isaac.toys";
const TEMPLATE = readFileSync(new URL("./sw.template.js", import.meta.url), "utf-8");
const PRECACHE = ["/assets/index-a1.js", "/assets/items-a1.webp"];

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
  /**
   * What the network answers for a path, when not `network <path>`: a body, a 404, a whole answer that is
   * not a plain same-site one, or no answer at all.
   */
  const served = new Map<string, string | "missing" | "cors" | "unreachable">();
  // As the real fetch, it takes a request or a URL.
  const network = vi.fn(async (input: string | FakeRequest) => {
    const request = typeof input === "string" ? new FakeRequest(input) : input;
    fetched.push(request);
    const path = new URL(request.url).pathname;
    const given = served.get(path);
    if (!online.value || given === "unreachable") throw new TypeError("Failed to fetch");
    if (path === "/missing.js" || given === "missing") return respond("not found", { ok: false });
    if (given === "cors") return respond(`cors ${path}`, { type: "cors" });
    return respond(given ?? `network ${path}`);
  });
  const store = (name: string) => stores.get(name) ?? stores.set(name, new Map()).get(name)!;
  const caches = {
    open: async (name: string) => ({
      addAll: async (requests: FakeRequest[]) => {
        for (const request of requests) store(name).set(request.url, await network(request));
      },
      // As the real Cache API, put takes a request or a URL. A write takes a moment, as a real one does, so
      // only what the worker asks the browser to wait for (waitUntil) is sure to be written.
      put: async (request: string | FakeRequest, response: FakeResponse) => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        store(name).set(keyOf(request), response);
      },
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
  /**
   * The answer the worker gives, or null when it leaves the request to the browser. Whatever the worker
   * asked the browser to wait for (`waitUntil`) has finished by the time this returns.
   */
  const request = async (url: string, init: { method?: string; mode?: string } = {}): Promise<FakeResponse | null> => {
    const given: { answer: Promise<FakeResponse> | null } = { answer: null };
    const waits: Promise<unknown>[] = [];
    handlers.get("fetch")!({
      request: new FakeRequest(url, init),
      respondWith: (promise: Promise<FakeResponse>) => (given.answer = promise),
      waitUntil: (promise: Promise<unknown>) => void waits.push(promise),
    });
    const answer = given.answer === null ? null : await given.answer;
    await Promise.all(waits);
    return answer;
  };
  /** The stored shell's body: what an offline visit opens. */
  const shell = () => stores.get(`isaac-toys-${version}`)?.get(`${ORIGIN}/`)?.body;
  return { stores, online, fetched, served, network, self, lifecycle, request, shell };
}

describe("the offline worker", () => {
  it("stores the shell and every listed file at install, past the HTTP cache, then takes over at once", async () => {
    const w = world();
    await w.lifecycle("install");
    expect([...w.stores.get("isaac-toys-v2")!.keys()]).toEqual([
      `${ORIGIN}/`,
      `${ORIGIN}/assets/index-a1.js`,
      `${ORIGIN}/assets/items-a1.webp`,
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

  it("keeps the stored shell as fresh as the last online visit, Community synergies and all", async () => {
    const w = world();
    await w.lifecycle("install");
    w.served.set("/", "home with the newer Community list");
    expect((await w.request("/items/brimstone", { mode: "navigate" }))!.body).toBe("network /items/brimstone");
    expect(w.shell()).toBe("home with the newer Community list");
    w.online.value = false;
    expect((await w.request("/pools/devil-room", { mode: "navigate" }))!.body).toBe("home with the newer Community list");
  });

  it("stores a builder visit's own page as the shell, with no second request", async () => {
    const w = world();
    await w.lifecycle("install");
    w.served.set("/", "the builder, fresh");
    w.fetched.length = 0;
    await w.request("/?i=118.38", { mode: "navigate" });
    expect(w.fetched.map((r) => new URL(r.url).pathname)).toEqual(["/"]);
    expect(w.shell()).toBe("the builder, fresh");
  });

  it("keeps the old shell when the page or the shell's own refresh fails", async () => {
    const w = world();
    await w.lifecycle("install");
    w.served.set("/items/not-an-item", "missing");
    w.served.set("/", "a 404 never becomes the shell");
    expect((await w.request("/items/not-an-item", { mode: "navigate" }))!.ok).toBe(false);
    expect(w.shell()).toBe("network /");
    w.served.set("/", "unreachable");
    expect((await w.request("/items/brimstone", { mode: "navigate" }))!.body).toBe("network /items/brimstone");
    expect(w.shell()).toBe("network /");
    w.served.set("/", "missing");
    await w.request("/items/brimstone", { mode: "navigate" });
    expect(w.shell()).toBe("network /");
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
    expect((await w.request("/assets/items-a1.webp"))!.body).toBe("network /assets/items-a1.webp");
    expect(w.network).not.toHaveBeenCalled();
  });

  it("keeps a good new file for next time, and never a failed one or an older build's", async () => {
    const w = world("v2", { "isaac-toys-v1": { "/assets/old.js": "old build" } });
    expect((await w.request("/assets/new-b2.js"))!.body).toBe("network /assets/new-b2.js");
    expect((await w.request("/missing.js"))!.ok).toBe(false);
    w.served.set("/assets/odd.js", "cors");
    expect((await w.request("/assets/odd.js"))!.body).toBe("cors /assets/odd.js");
    expect((await w.request("/assets/old.js"))!.body).toBe("network /assets/old.js");
    expect([...w.stores.get("isaac-toys-v2")!.keys()].sort()).toEqual([
      `${ORIGIN}/assets/new-b2.js`,
      `${ORIGIN}/assets/old.js`,
    ]);
  });

  it("leaves the API, the downloads, the owner's inbox, other sites and anything but a GET to the browser", async () => {
    const w = world();
    expect(await w.request("/api/analyze")).toBeNull();
    expect(await w.request("/api/community")).toBeNull();
    // A mod's zip, by a click (the browser navigates to a download) or fetched: never stored, never an old one.
    expect(await w.request("/downloads/pawn-shop.zip", { mode: "navigate" })).toBeNull();
    expect(await w.request("/downloads/pawn-shop.zip")).toBeNull();
    expect(await w.request("/admin", { mode: "navigate" })).toBeNull();
    expect(await w.request("/admin/inbox")).toBeNull();
    expect(await w.request("https://www.googletagmanager.com/gtm.js")).toBeNull();
    expect(await w.request("/assets/index-a1.js", { method: "POST" })).toBeNull();
    // A page whose name only starts like the inbox's is still a page.
    expect(await w.request("/administrator", { mode: "navigate" })).not.toBeNull();
  });
});
