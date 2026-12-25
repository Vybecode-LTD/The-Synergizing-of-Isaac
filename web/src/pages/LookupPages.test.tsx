import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import detailsJson from "@data/details.json";
import { App } from "../App";
import { gameData } from "../engine/data";
import * as detailsModule from "../engine/details";
import { type Details, PAGE_DETAILS_ELEMENT_ID } from "../engine/details";
import { resetDetails } from "../hooks/useDetails";

// dev plans/contracts/game-lines-and-lookups.md, part C: the three list pages.
const details = detailsJson as unknown as Details;

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

/** Let the chunk arrive (or fail) and the page settle. */
const settle = () => act(async () => void (await detailsModule.loadDetails().catch(() => undefined)));
const offline = () => vi.spyOn(detailsModule, "loadDetails").mockRejectedValue(new Error("offline"));

/**
 * Put a block in the page as the server does (api/app/server_copy.py, details_tag), and the address bar
 * where that page is: the block is read only on the page it was sent for.
 */
function sent(path: string, block: Partial<Details>, at = path) {
  window.history.replaceState(null, "", at);
  const el = document.createElement("script");
  el.type = "application/json";
  el.id = PAGE_DETAILS_ELEMENT_ID;
  el.setAttribute("data-path", path);
  el.textContent = JSON.stringify({
    source: details.source,
    version: details.version,
    items: {},
    trinkets: {},
    birthright: {},
    ...block,
  });
  document.head.append(el);
}

const list = (name: string) => screen.getByRole("list", { name });
const rows = () => [...document.querySelectorAll<HTMLElement>(".lookup__row")];
const row = (name: string) => rows().find((r) => within(r).queryByRole("link", { name }));
const names = () => rows().map((r) => r.querySelector(".name-link")?.textContent);
const said = (r: HTMLElement) => [...r.querySelectorAll(".game-lines > li")].map((line) => line.textContent);
const count = () => document.querySelector(".count")?.textContent;
const filter = (label: string) => screen.getByRole("searchbox", { name: label });
const type = (box: HTMLElement, value: string) => fireEvent.change(box, { target: { value } });
const SOURCE = `The game’s own description lines, as of Repentance+ ${details.version}. A number can differ in Repentance.`;

const having = (part: "abyss" | "wisp") => Object.values(details.items).filter((detail) => detail[part]).length;

beforeEach(() => resetDetails());
afterEach(() => {
  vi.restoreAllMocks();
  document.getElementById(PAGE_DETAILS_ELEMENT_ID)?.remove();
  window.history.replaceState(null, "", "/");
});

describe("the Abyss locusts page", () => {
  it("stands before the lines arrive, then lists every item's locust by name", async () => {
    open("/abyss-locusts");
    expect(screen.getByRole("heading", { level: 1, name: "Abyss locusts" })).toBeInTheDocument();
    expect(document.title).toBe("Every Abyss Locust: Binding of Isaac Repentance | isaac.toys");
    const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(trail).getByRole("link", { name: "Items" })).toHaveAttribute("href", "/items");
    expect(screen.getByRole("link", { name: "More about Abyss" })).toHaveAttribute("href", "/items/abyss");
    // Nothing to list yet, and the list says it is still filling.
    expect(list("Abyss locusts")).toHaveAttribute("aria-busy", "true");
    expect(rows()).toHaveLength(0);
    expect(count()).toBeUndefined();

    await settle();
    const total = having("abyss");
    expect(total).toBeGreaterThan(700);
    expect(rows()).toHaveLength(total);
    expect(count()).toBe(`${total} items`);
    expect(list("Abyss locusts")).toHaveAttribute("aria-busy", "false");
    expect(screen.getByText(SOURCE)).toBeInTheDocument();
    const brimstone = row("Brimstone")!;
    expect(within(brimstone).getByRole("link", { name: "Brimstone" })).toHaveAttribute("href", "/items/brimstone");
    expect(said(brimstone)).toEqual(details.items["118"]!.abyss);
    expect(brimstone.querySelector(".sprite")).not.toBeNull();
    // The locust, not the item's own lines.
    expect(brimstone).not.toHaveTextContent(details.items["118"]!.lines![0]!);
    const listed = names();
    expect(listed).toEqual([...listed].sort((a, b) => (a! < b! ? -1 : a! > b! ? 1 : 0)));
    // Key Piece 1 is the one item Abyss makes nothing of.
    expect(total).toBe(gameData.items.length - 1);
  });

  it("narrows by an item's name or by what its locust does, and says so", async () => {
    open("/abyss-locusts");
    await settle();
    const total = having("abyss");
    const box = filter("Search Abyss locusts");

    type(box, "brimstone");
    expect(names()).toContain("Brimstone");
    expect(rows().length).toBeLessThan(20);
    expect(count()).toBe(`${rows().length} of ${total} items`);

    // "rerolling" is in The D6's locust line, and in no part of its name.
    type(box, "Rerolling");
    expect(names()).toContain("The D6");
    for (const r of rows()) expect(r.textContent?.toLowerCase()).toContain("rerolling");
    expect(count()).toBe(`${rows().length} of ${total} items`);

    type(box, "zzzz");
    expect(rows()).toHaveLength(0);
    expect(count()).toBe(`0 of ${total} items`);
    expect(screen.getByText("Nothing here matches that. Clear the box to see them all.")).toBeInTheDocument();

    type(box, "");
    expect(rows()).toHaveLength(total);
    expect(count()).toBe(`${total} items`);
    expect(screen.queryByText("Nothing here matches that. Clear the box to see them all.")).not.toBeInTheDocument();
  });

  it("paints the rows the server sent with the page at once, even if the file never arrives", async () => {
    const part = Object.fromEntries(
      Object.entries(details.items)
        .filter(([, detail]) => detail.abyss)
        .map(([id, detail]) => [id, { abyss: detail.abyss }]),
    );
    sent("/abyss-locusts", { items: part });
    offline();
    open("/abyss-locusts");
    // The first render has them: nothing is waited for.
    expect(rows()).toHaveLength(having("abyss"));
    expect(count()).toBe(`${having("abyss")} items`);
    expect(said(row("Brimstone")!)).toEqual(details.items["118"]!.abyss);
    await settle();
    expect(rows()).toHaveLength(having("abyss"));
  });

  it("does not take another page's block for its own", async () => {
    // As after a click from Brimstone's page: its block is still in the head, the address has moved on.
    sent("/items/brimstone", { items: { "118": details.items["118"]! } }, "/abyss-locusts");
    offline();
    open("/abyss-locusts");
    await settle();
    expect(rows()).toHaveLength(0);
    expect(list("Abyss locusts")).toHaveAttribute("aria-busy", "true");
  });

  it("keeps its heading, its words and its links when the descriptions can't be fetched", async () => {
    offline();
    open("/abyss-locusts");
    await settle();
    expect(screen.getByRole("heading", { level: 1, name: "Abyss locusts" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "More about Abyss" })).toBeInTheDocument();
    expect(rows()).toHaveLength(0);
    expect(count()).toBeUndefined();
    expect(screen.queryByText("Nothing here matches that. Clear the box to see them all.")).not.toBeInTheDocument();
  });
});

describe("the Book of Virtues wisps page", () => {
  it("lists the wisp of every active item that makes one, and no passive item", async () => {
    open("/book-of-virtues-wisps");
    expect(screen.getByRole("heading", { level: 1, name: "Book of Virtues wisps" })).toBeInTheDocument();
    expect(document.title).toBe("All Book of Virtues Wisps: Binding of Isaac | isaac.toys");
    expect(screen.getByRole("link", { name: "More about Book of Virtues" })).toHaveAttribute("href", "/items/book-of-virtues");
    expect(within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByRole("link", { name: "Items" })).toBeInTheDocument();
    await settle();
    const total = having("wisp");
    expect(total).toBeGreaterThan(100);
    expect(rows()).toHaveLength(total);
    expect(count()).toBe(`${total} items`);
    expect(said(row("The D6")!)).toEqual(details.items["105"]!.wisp);
    expect(row("Brimstone")).toBeUndefined();
    const actives = new Set(gameData.items.filter((item) => item.type === "active").map((item) => item.name));
    expect(names().every((name) => actives.has(name!))).toBe(true);
    expect(screen.getByText(SOURCE)).toBeInTheDocument();
  });

  it("narrows to the wisps that say a word", async () => {
    open("/book-of-virtues-wisps");
    await settle();
    type(filter("Search Book of Virtues wisps"), "outer wisp");
    expect(rows().length).toBeGreaterThan(0);
    expect(rows().length).toBeLessThan(having("wisp"));
    for (const r of rows()) expect(r.textContent?.toLowerCase()).toContain("outer wisp");
    expect(count()).toBe(`${rows().length} of ${having("wisp")} items`);
  });
});

describe("the Birthright page", () => {
  it("says what Birthright does for every character, in the roster's order", async () => {
    open("/birthright");
    expect(screen.getByRole("heading", { level: 1, name: "Birthright for every character" })).toBeInTheDocument();
    expect(document.title).toBe(`All ${gameData.characters.length} Birthright Effects: Binding of Isaac | isaac.toys`);
    const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(trail).getByRole("link", { name: "Characters" })).toHaveAttribute("href", "/characters");
    expect(screen.getByRole("link", { name: "More about Birthright" })).toHaveAttribute("href", "/items/birthright");
    await settle();
    expect(names()).toEqual(gameData.characters.map((character) => character.name));
    expect(count()).toBe(`${gameData.characters.length} characters`);
    const azazel = row("Azazel")!;
    expect(within(azazel).getByRole("link", { name: "Azazel" })).toHaveAttribute("href", "/characters/azazel");
    expect(said(azazel)).toEqual(details.birthright.azazel);
    expect(azazel.querySelector(".portrait")).not.toBeNull();
    // Every line of a character whose Birthright does more than one thing.
    const several = Object.entries(details.birthright).find(([, lines]) => lines.length > 1)!;
    expect(said(row(gameData.characterBySlug.get(several[0])!.name)!)).toEqual(several[1]);
  });

  it("narrows by a character's name or by what Birthright does", async () => {
    open("/birthright");
    await settle();
    const box = filter("Search Birthright for every character");
    type(box, "azazel");
    expect(names()).toContain("Azazel");
    expect(count()).toBe(`${rows().length} of ${gameData.characters.length} characters`);
    type(box, "brimstone beam");
    expect(names()).toEqual(["Azazel"]);
  });

  it("paints the lines the server sent with the page", () => {
    sent("/birthright", { birthright: details.birthright });
    offline();
    open("/birthright");
    expect(rows()).toHaveLength(gameData.characters.length);
  });
});

describe("addresses near the three pages", () => {
  it.each(["/Abyss-Locusts", "/abyss-locusts/brimstone", "/birthright/isaac", "/book-of-virtues-wisp"])(
    "has no page at %s",
    (path) => {
      open(path);
      expect(screen.getByRole("heading", { level: 1, name: "This room is empty" })).toBeInTheDocument();
      expect(document.querySelector(".lookup")).toBeNull();
    },
  );
});
