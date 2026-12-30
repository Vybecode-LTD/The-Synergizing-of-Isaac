import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import detailsJson from "@data/details.json";
import { App } from "../App";
import { gameData } from "../engine/data";
import * as detailsModule from "../engine/details";
import { type Details, PAGE_DETAILS_ELEMENT_ID } from "../engine/details";
import { resetDetails } from "../hooks/useDetails";
import { OWN_CELLS } from "../components/Sprite";
import { pageContent } from "../seo";
import { cellOf } from "../test/sprites";

// dev plans/contracts/cards-runes-pills-pages.md: the pages of the cards, runes and pills.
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

/** Put a block in the page as the server does (details_tag), and the address bar where that page is. */
function sent(path: string, block: Partial<Details>) {
  window.history.replaceState(null, "", path);
  const el = document.createElement("script");
  el.type = "application/json";
  el.id = PAGE_DETAILS_ELEMENT_ID;
  el.setAttribute("data-path", path);
  const empty = { items: {}, trinkets: {}, birthright: {}, cards: {}, pills: {} };
  el.textContent = JSON.stringify({ source: details.source, version: details.version, ...empty, ...block });
  document.head.append(el);
}

const rows = () => [...document.querySelectorAll<HTMLElement>(".lookup__row")];
const row = (name: string) => rows().find((r) => within(r).queryByRole("link", { name }))!;
const names = () => rows().map((r) => r.querySelector(".name-link")?.textContent);
const said = (r: HTMLElement) => [...r.querySelectorAll(".game-lines > li")].map((line) => line.textContent);
const count = () => document.querySelector(".count")?.textContent;
const sections = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const type = (box: HTMLElement, value: string) => fireEvent.change(box, { target: { value } });
const pictures = (el: ParentNode) => el.querySelectorAll('.sprite[data-kind="own"]').length;
const NOTHING = "Nothing here matches that. Clear the box to see them all.";

/** A row of a page's facts, or of "What the game says": the text beside a label. */
function fact(label: string): HTMLElement | undefined {
  const term = [...document.querySelectorAll("dt")].find((dt) => dt.textContent === label);
  return (term?.nextElementSibling as HTMLElement | null) ?? undefined;
}

beforeEach(() => resetDetails());
afterEach(() => {
  vi.restoreAllMocks();
  document.getElementById(PAGE_DETAILS_ELEMENT_ID)?.remove();
  window.history.replaceState(null, "", "/");
});

describe("the cards and runes page", () => {
  it("lists all 97 in sections by type, each with its picture, its link and its lines", async () => {
    open("/cards");
    expect(screen.getByRole("heading", { level: 1, name: "Cards and runes" })).toBeInTheDocument();
    expect(document.title).toBe("All 97 Cards and Runes: Binding of Isaac | isaac.toys");
    await settle();
    expect(rows()).toHaveLength(97);
    expect(count()).toBe("97 cards and runes");
    expect(sections()).toEqual([
      "Tarot cards",
      "Reversed tarot cards",
      "Playing cards",
      "Special cards",
      "Runes",
      "Soul stones",
      "Objects",
    ]);
    const runes = screen.getByRole("list", { name: "Runes" });
    expect(within(runes).getAllByRole("link")).toHaveLength(11);
    const fool = row("0 - The Fool");
    expect(within(fool).getByRole("link")).toHaveAttribute("href", "/cards/the-fool");
    expect(said(fool)).toEqual(details.cards!["1"]!.lines);
    for (const r of rows()) expect(pictures(r)).toBe(1);
  });

  it.each(["cards", "pills"] as const)("gives every one of the %s its own picture", (list) => {
    open(`/${list}`);
    const cells = rows().map((r) => cellOf(r.querySelector<HTMLElement>(".sprite")));
    const slugs = rows().map((r) => r.querySelector(".name-link")!.getAttribute("href")!.slice(1));
    expect(cells).toEqual(slugs.map((name) => OWN_CELLS.get(name)));
    expect(new Set(cells).size).toBe(gameData[list].length);
  });

  it("narrows by a name or by what it does, and drops the sections with nothing left", async () => {
    open("/cards");
    await settle();
    const box = screen.getByRole("searchbox", { name: "Search Cards and runes" });
    type(box, "hagalaz");
    expect(names()).toEqual(["Hagalaz"]);
    expect(sections()).toEqual(["Runes"]);
    expect(count()).toBe("1 of 97 cards and runes");
    // Words of its line, and of no card's name.
    type(box, "blood donation");
    expect(names()).toEqual(["XIV - Temperance"]);
    type(box, "zzzz");
    expect(rows()).toHaveLength(0);
    expect(screen.getByText(NOTHING)).toBeInTheDocument();
    type(box, "");
    expect(rows()).toHaveLength(97);
  });

  it("paints the lines the server sent, even if the file never arrives", () => {
    const lines = Object.fromEntries(Object.entries(details.cards!).map(([id, entry]) => [id, { lines: entry.lines }]));
    sent("/cards", { cards: lines });
    offline();
    open("/cards");
    expect(said(row("Hagalaz"))).toEqual(details.cards!["32"]!.lines);
  });

  it("still links every one when the lines can't be fetched", async () => {
    offline();
    open("/cards");
    await settle();
    expect(rows()).toHaveLength(97);
    expect(document.querySelectorAll(".game-lines")).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Hagalaz" })).toHaveAttribute("href", "/cards/hagalaz");
  });
});

describe("the pills page", () => {
  it("lists all 50 in one list, and narrows", async () => {
    open("/pills");
    expect(document.title).toBe("All 50 Pill Effects: Binding of Isaac | isaac.toys");
    await settle();
    expect(rows()).toHaveLength(50);
    expect(count()).toBe("50 pills");
    expect(sections()).toEqual([]);
    expect(said(row("Range Down"))).toEqual(["-1 range"]);
    type(screen.getByRole("searchbox", { name: "Search Pills" }), "range");
    expect(names()).toContain("Range Up");
    expect(count()).toBe(`${rows().length} of 50 pills`);
  });
});

describe("a card's page", () => {
  it("says its type, quote, lines and conditions, and links what they name", async () => {
    open("/cards/temperance");
    expect(screen.getByRole("heading", { level: 1, name: "XIV - Temperance" })).toBeInTheDocument();
    const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(trail).getByRole("link", { name: "Cards and runes" })).toHaveAttribute("href", "/cards");
    expect(fact("Type")).toHaveTextContent("Tarot card");
    expect(fact("Pickup quote")).toHaveTextContent("“May you be pure in heart”");
    expect(fact("Unlock")).toBeUndefined();
    const works = fact("Works with")!;
    expect(within(works).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/items/tarot-cloth",
      "/items/blank-card",
    ]);
    await settle();
    expect(screen.getByRole("heading", { level: 2, name: "What the game says" })).toBeInTheDocument();
    expect(fact("In Greed Mode")).toHaveTextContent("Spawns a devil beggar");
    expect(fact("In Greed Mode and with Tarot Cloth")).toHaveTextContent("Spawns 2 devil beggars");
  });

  it("says how to unlock it, and lets the visitor tick it", () => {
    open("/cards/justice-reversed");
    expect(fact("Type")).toHaveTextContent("Reversed tarot card");
    expect(fact("Unlock")).toHaveTextContent("Beat Challenge #43 (Cantripped) (achievement 532)");
    expect(screen.getByRole("checkbox", { name: "I have this unlocked" })).toBeInTheDocument();
    expect(within(fact("Works with")!).getByRole("link", { name: "The Left Hand" })).toHaveAttribute(
      "href",
      "/trinkets/the-left-hand",
    );
  });

  it("offers the ones around it of its own type, each with a picture", () => {
    open("/cards/the-fool");
    const more = screen.getByRole("region", { name: "More tarot cards" });
    const found = within(more)
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    expect(found).toHaveLength(6);
    expect(found).toContain("/cards/the-magician");
    expect(found).toContain("/cards/the-world");
    expect(pictures(more)).toBe(6);
  });
});

describe("a pill's page", () => {
  it("says what a horse pill does apart, and has no quote or type of a card", async () => {
    open("/pills/range-down");
    await settle();
    expect(fact("Horse pill")).toHaveTextContent("-2 range");
    expect(fact("Horse pill and with False PHD")).toHaveTextContent("+1.2 damage");
    expect(fact("Type")).toBeUndefined();
    expect(fact("Pickup quote")).toBeUndefined();
    expect(screen.getByRole("region", { name: "More pills" })).toBeInTheDocument();
  });

  it("keeps the one quote a pill has", () => {
    open("/pills/i-found-pills");
    expect(fact("Pickup quote")).toHaveTextContent("“...and ate them”");
  });
});

describe("the ways in", () => {
  it("links both lists from the footer", () => {
    open("/about");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: "Cards and runes" })).toHaveAttribute("href", "/cards");
    expect(within(footer).getByRole("link", { name: "Pills" })).toHaveAttribute("href", "/pills");
  });

  it.each([
    ["/items/tarot-cloth", "/cards"],
    ["/items/placebo", "/pills"],
    ["/items/phd", "/pills"],
    ["/trinkets/the-left-hand", "/cards"],
    ["/trinkets/safety-scissors", "/pills"],
  ])("links the list from %s, whose lines name it", (path, list) => {
    open(path);
    expect(within(fact("Works with")!).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([list]);
  });

  it("says nothing of them on an item no card or pill names", () => {
    open("/items/brimstone");
    expect(fact("Works with")).toBeUndefined();
  });
});

describe("addresses near them", () => {
  it.each(["/Cards", "/Pills", "/runes", "/cards/the-fool/x", "/cards/0-the-fool"])("has no page at %s", (path) => {
    open(path);
    expect(screen.getByRole("heading", { level: 1, name: pageContent.notFound.h1 })).toBeInTheDocument();
    expect(rows()).toHaveLength(0);
  });

  it("points an unknown card back to the list", () => {
    open("/cards/hagalazz");
    expect(screen.getByRole("link", { name: "Browse all cards and runes" })).toHaveAttribute("href", "/cards");
  });
});
