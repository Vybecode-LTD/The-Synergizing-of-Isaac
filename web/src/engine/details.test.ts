import { afterEach, describe, expect, it, vi } from "vitest";
import detailsJson from "@data/details.json";
import { pageContent } from "../seo";
import { gameData } from "./data";
import {
  type Detail,
  type Details,
  PAGE_DETAILS_ELEMENT_ID,
  birthrightLines,
  birthrightRows,
  detailFor,
  detailRows,
  detailTexts,
  loadDetails,
  readPageDetails,
  searchLines,
} from "./details";

// dev plans/contracts/game-descriptions.md
const details = detailsJson as unknown as Details;
const words = pageContent.details;

/** Put a block in the page as the server does (api/app/server_copy.py, details_tag). */
function sent(text: string, path?: string) {
  const el = document.createElement("script");
  el.type = "application/json";
  el.id = PAGE_DETAILS_ELEMENT_ID;
  if (path !== undefined) el.setAttribute("data-path", path);
  el.textContent = text;
  document.head.append(el);
}

afterEach(() => {
  vi.doUnmock("@data/details.json");
  vi.resetModules();
  document.getElementById(PAGE_DETAILS_ELEMENT_ID)?.remove();
});

describe("the game's own descriptions", () => {
  it("finds an item's detail and a trinket's by their own ids", () => {
    expect(detailFor(details, "item", 2)).toEqual({
      lines: ["Fires 3 tears in a cone shape"],
      notes: [{ label: "With another copy", lines: ["Fires 1 additional tear"] }],
      abyss: ["x3 locusts 1.5x Isaac's damage"],
    });
    // Trinket 2 is Petrified Poop, not The Inner Eye.
    expect(detailFor(details, "trinket", 2)).not.toEqual(detailFor(details, "item", 2));
    expect(detailFor(details, "trinket", 23)?.notes?.map((note) => note.label)).toEqual([
      "Golden or with Mom's Box",
      "Golden and with Mom's Box",
    ]);
  });

  it("has nothing for a pickup the game gives no line", () => {
    expect(detailFor(details, "trinket", 27)).toBeUndefined();
    expect(detailFor(details, "item", 99_999)).toBeUndefined();
  });

  it("writes a detail as plain lines in the order the page shows it", () => {
    const detail: Detail = {
      lines: ["One", "Two"],
      notes: [
        { label: "As Judas", lines: ["Three", "Four"] },
        { label: "Golden", lines: ["Five"] },
      ],
      abyss: ["Six"],
      wisp: ["Seven"],
    };
    expect(detailTexts(detail, words)).toEqual([
      "One",
      "Two",
      "As Judas: Three",
      "As Judas: Four",
      "Golden: Five",
      "Abyss locust: Six",
      "Book of Virtues wisp: Seven",
    ]);
    expect(detailTexts({ abyss: ["Only a locust"] }, words)).toEqual(["Abyss locust: Only a locust"]);
    expect(detailTexts(undefined, words)).toEqual([]);
  });

  it("says what Birthright does for a character, and nothing for a name it does not know", () => {
    expect(birthrightLines(details, "azazel")).toEqual(["Massively increases the width of Azazel's Brimstone beam"]);
    expect(birthrightLines(details, "nobody")).toEqual([]);
  });

  it("describes only pickups and characters the site has, and every item and character", () => {
    const items = Object.keys(details.items).map(Number);
    expect(items.filter((id) => !gameData.itemById.has(id))).toEqual([]);
    expect(items).toHaveLength(gameData.items.length);
    const trinkets = new Set(gameData.trinkets.map((trinket) => trinket.id));
    expect(Object.keys(details.trinkets).filter((id) => !trinkets.has(Number(id)))).toEqual([]);
    expect(Object.keys(details.birthright).sort()).toEqual(gameData.characters.map((c) => c.slug).sort());
    expect(Object.keys(details.cards!).map(Number)).toEqual(gameData.cards.map((card) => card.id));
    expect(Object.keys(details.pills!).map(Number)).toEqual(gameData.pills.map((pill) => pill.id));
    // No markup from the game's file reaches a page.
    const every = [details.items, details.trinkets, details.cards!, details.pills!]
      .flatMap((entries) => Object.values(entries))
      .flatMap((detail) => detailTexts(detail, words));
    expect(every.length).toBeGreaterThan(2500);
    expect(every.filter((line) => /[<>]/.test(line) || line.trim() !== line || line === "")).toEqual([]);
  });
});

describe("the page's own lines, sent with it", () => {
  const own = {
    source: details.source,
    version: details.version,
    items: { "2": details.items["2"] },
    trinkets: {},
    birthright: {},
  };

  it("reads the block the server put in the head, in the file's own shape", () => {
    expect(readPageDetails()).toBeNull();
    sent(JSON.stringify(own));
    const found = readPageDetails()!;
    expect(found).toEqual(own);
    expect(detailFor(found, "item", 2)).toEqual(details.items["2"]);
    // Only this page's: another item's lines wait for the whole file.
    expect(detailFor(found, "item", 105)).toBeUndefined();
    expect(birthrightLines(found, "azazel")).toEqual([]);
  });

  it.each([
    ["not JSON", "{oops"],
    ["a list", "[]"],
    ["a word", '"hello"'],
    ["nothing", "null"],
    ["no version", JSON.stringify({ ...own, version: undefined })],
    ["a version that is not text", JSON.stringify({ ...own, version: 1 })],
    ["no items", JSON.stringify({ ...own, items: undefined })],
    ["trinkets as a list", JSON.stringify({ ...own, trinkets: [] })],
    ["no Birthright lines", JSON.stringify({ ...own, birthright: null })],
    ["an empty block", ""],
  ])("takes %s for no block at all, so the page still opens", (_, text) => {
    sent(text);
    expect(readPageDetails()).toBeNull();
  });

  // dev plans/contracts/cards-runes-pills-pages.md: only a card's, a pill's or their lists' block has these two.
  it("reads a card's lines and a pill's, and takes a block without them for one with none", () => {
    sent(JSON.stringify({ ...own, cards: { "1": details.cards!["1"] }, pills: {} }));
    expect(detailFor(readPageDetails()!, "card", 1)).toEqual(details.cards!["1"]);
    expect(detailFor(readPageDetails()!, "pill", 1)).toBeUndefined();
    document.getElementById(PAGE_DETAILS_ELEMENT_ID)!.textContent = JSON.stringify(own);
    expect(detailFor(readPageDetails()!, "card", 1)).toBeUndefined();
    document.getElementById(PAGE_DETAILS_ELEMENT_ID)!.textContent = JSON.stringify({ ...own, cards: [] });
    expect(readPageDetails()).toBeNull();
  });

  it("reads nothing where there is no page", () => {
    expect(readPageDetails(new Document())).toBeNull();
  });

  // dev plans/contracts/game-lines-and-lookups.md: a list page's block is one part of every item's entry.
  it("reads a block only on the page it was sent for", () => {
    sent(JSON.stringify(own), "/items/the-inner-eye");
    expect(readPageDetails(document, "/items/the-inner-eye")).toEqual(own);
    expect(readPageDetails(document, "/items/the-inner-eye/")).toEqual(own);
    expect(readPageDetails(document, "/items/the-d6")).toBeNull();
    expect(readPageDetails(document, "/")).toBeNull();
  });

  it("reads the home page's own block on the home page", () => {
    sent(JSON.stringify(own), "/");
    expect(readPageDetails(document, "/")).toEqual(own);
    expect(readPageDetails(document, "/items")).toBeNull();
  });

  it("still reads a block that names no page, as the ones sent before did", () => {
    sent(JSON.stringify(own));
    expect(readPageDetails(document, "/anywhere")).toEqual(own);
  });
});

// dev plans/contracts/game-lines-and-lookups.md
describe("what a search reads of a pickup", () => {
  it("is the lines the game always shows, and nothing conditional", () => {
    const brimstone = details.items["118"]!;
    expect(brimstone.notes?.length).toBeGreaterThan(0);
    expect(searchLines(details, "item", 118)).toEqual(brimstone.lines);
    const all = searchLines(details, "item", 118).join(" ");
    for (const note of brimstone.notes!) for (const line of note.lines) expect(all).not.toContain(line);
    for (const line of brimstone.abyss!) expect(all).not.toContain(line);
  });

  it("is nothing before the details have loaded, and for a pickup the game gives no line", () => {
    expect(searchLines(null, "item", 118)).toEqual([]);
    expect(details.trinkets).not.toHaveProperty("27");
    expect(searchLines(details, "trinket", 27)).toEqual([]);
    // An item that has a locust but no line of its own.
    const silent = Object.entries(details.items).find(([, detail]) => !detail.lines && detail.abyss)!;
    expect(searchLines(details, "item", Number(silent[0]))).toEqual([]);
  });

  it("reads a trinket's lines from the trinkets, not the item with the same number", () => {
    expect(searchLines(details, "trinket", 1)).toEqual(details.trinkets["1"]!.lines);
    expect(searchLines(details, "trinket", 1)).not.toEqual(searchLines(details, "item", 1));
  });
});

describe("the rows of the list pages", () => {
  const nameOf = (id: number) => gameData.itemById.get(id)!.name;

  it.each(["abyss", "wisp"] as const)("lists every item that has the %s part, with its lines, by name", (part) => {
    const rows = detailRows(details, gameData, part);
    const having = Object.entries(details.items).filter(([, detail]) => detail[part]);
    expect(rows.length).toBe(having.length);
    expect(rows.length).toBeGreaterThan(100);
    for (const row of rows) expect(row.lines).toEqual(details.items[String(row.id)]![part]);
    const listed = rows.map((row) => nameOf(row.id));
    // Code-point order, as the server sorts: not the order of the file, and not a locale's.
    expect(listed).toEqual([...listed].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
    expect(listed).not.toEqual(having.map(([id]) => nameOf(Number(id))));
  });

  it("leaves out the items that have no such part", () => {
    const actives = new Set(gameData.items.filter((item) => item.type === "active").map((item) => item.id));
    const wisps = detailRows(details, gameData, "wisp");
    // Only an active item makes a wisp, and the passive Brimstone has a locust but none.
    expect(wisps.every((row) => actives.has(row.id))).toBe(true);
    expect(wisps.some((row) => row.id === 118)).toBe(false);
    expect(detailRows(details, gameData, "abyss").some((row) => row.id === 118)).toBe(true);
  });

  it("lists Birthright for every character in the roster's order", () => {
    const rows = birthrightRows(details, gameData);
    expect(rows.map((row) => row.slug)).toEqual(gameData.characters.map((character) => character.slug));
    for (const row of rows) expect(row.lines).toEqual(details.birthright[row.slug]);
    // A character the file has no line for is left out, not listed empty.
    const rest = Object.fromEntries(Object.entries(details.birthright).filter(([slug]) => slug !== "isaac"));
    expect(birthrightRows({ ...details, birthright: rest }, gameData).map((row) => row.slug)).not.toContain("isaac");
  });
});

describe("loading them", () => {
  it("fetches the file once however many pages ask", async () => {
    const first = loadDetails();
    expect(loadDetails()).toBe(first);
    expect((await first).version).toBe(details.version);
    expect((await first).items["2"]).toEqual(details.items["2"]);
  });

  it("can be tried again after a fetch that failed", async () => {
    vi.resetModules();
    vi.doMock("@data/details.json", () => {
      throw new Error("offline");
    });
    const fresh = await import("./details");
    await expect(fresh.loadDetails()).rejects.toThrow();
    // Positive control for the retry: the same module, once the file can be had.
    vi.doUnmock("@data/details.json");
    await expect(fresh.loadDetails()).resolves.toHaveProperty("version", details.version);
  });
});
