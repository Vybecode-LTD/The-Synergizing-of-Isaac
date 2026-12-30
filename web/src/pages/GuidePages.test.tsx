import { readFileSync } from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import guidesJson from "@data/guides.json";
import { App } from "../App";
import { OWN_CELLS } from "../components/Sprite";
import { gameData } from "../engine/data";
import * as guidesModule from "../engine/guides";
import { GUIDE_SECTIONS, type Guides, PAGE_GUIDES_ELEMENT_ID } from "../engine/guides";
import type { GuideSection } from "../engine/types";
import { resetGuides } from "../hooks/useGuides";
import { pageContent } from "../seo";
import { cellOf } from "../test/sprites";

// dev plans/contracts/guides.md: three lists, and a page for each room, boss and challenge.
const guides = guidesJson as unknown as Guides;
const words = pageContent.guideWords;

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

/** Let the chunk arrive (or fail) and the page settle. */
const settle = () => act(async () => void (await guidesModule.loadGuides().catch(() => undefined)));

/** Hold the chunk back: what is on the page meanwhile came with the page. */
function hold() {
  let arrive!: () => void;
  const held = new Promise<Guides>((resolve) => (arrive = () => resolve(guides)));
  vi.spyOn(guidesModule, "loadGuides").mockReturnValue(held);
  return () => act(async () => (arrive(), void (await held)));
}

/** Put a page's block in the head as the server does (guides_tag), and the address bar where that page is. */
function sent(section: GuideSection, slug: string) {
  const path = `/${section}/${slug}`;
  window.history.replaceState(null, "", path);
  const el = document.createElement("script");
  el.type = "application/json";
  el.id = PAGE_GUIDES_ELEMENT_ID;
  el.setAttribute("data-path", path);
  el.textContent = JSON.stringify({ rooms: {}, bosses: {}, challenges: {}, [section]: { [slug]: guides[section][slug] } });
  document.head.append(el);
}

const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const sections = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const region = (name: string) => within(screen.getByRole("region", { name }));
const lines = (name: string) => region(name).getAllByRole("listitem").map((li) => li.textContent);
const hrefs = (name: string) => region(name).getAllByRole("link").map((a) => a.getAttribute("href"));
const facts = () =>
  Object.fromEntries([...document.querySelectorAll(".facts dt")].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]));

beforeEach(() => resetGuides());
afterEach(() => {
  vi.restoreAllMocks();
  document.getElementById(PAGE_GUIDES_ELEMENT_ID)?.remove();
  window.history.replaceState(null, "", "/");
});

describe("the lists", () => {
  it.each(GUIDE_SECTIONS)("shows every one of the %s under its group, and asks for no guide", (section) => {
    const load = vi.spyOn(guidesModule, "loadGuides");
    open(`/${section}`);
    const groups = Object.entries<string>(words[section].groups);
    expect(sections()).toEqual(groups.map(([, name]) => name));
    for (const [group, name] of groups) {
      const entries = gameData.guides[section].filter((g) => g.group === group);
      expect(hrefs(name)).toEqual(entries.map((g) => `/${section}/${g.slug}`));
      const tiles = region(name).getAllByRole("link");
      entries.forEach((entry, n) => {
        expect(tiles[n]).toHaveTextContent(entry.name);
        expect(tiles[n]).toHaveTextContent(entry.note);
      });
    }
    expect(load).not.toHaveBeenCalled();
    // A group's name is its section's address on the page: none may take another's, or the page's own "main".
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    expect(ids).toEqual([...new Set(ids)]);
    expect(document.querySelector("#main")?.tagName).toBe("MAIN");
  });

  it("shows a boss's health on its tile, and nothing where it isn't one number", () => {
    open("/bosses");
    const tile = (slug: string) => document.querySelector(`main a[href="/bosses/${slug}"]`)!;
    expect(tile("monstro").querySelector(".guide-health")).toHaveTextContent("Health 250");
    expect(tile("fistula").querySelector(".guide-health")).toBeNull();
  });

  it.each(["rooms", "challenges"] as const)("gives every one of the %s the picture drawn for it", (section) => {
    open(`/${section}`);
    for (const entry of gameData.guides[section]) {
      const name = `${section}/${entry.slug}`;
      const art = document.querySelector<HTMLElement>(`main a[href="/${section}/${entry.slug}"] .sprite`);
      expect(OWN_CELLS.has(name), name).toBe(true);
      expect(cellOf(art), name).toBe(OWN_CELLS.get(name));
    }
  });

  // Decision 0012, point 3: the owner's words, in a circle, where a boss's picture would be.
  it("puts the badge on every boss, and says its words only on a boss's own page", async () => {
    const { unmount } = open("/bosses");
    const badges = document.querySelectorAll("main .tile .boss-badge");
    expect(badges).toHaveLength(gameData.guides.bosses.length);
    for (const badge of badges) expect(badge).toHaveAttribute("alt", "");
    unmount();
    open("/bosses/monstro");
    await settle();
    const drawn = readFileSync(path.resolve(import.meta.dirname, "../../../data/sprites/own/boss-badge.svg"), "utf8");
    const said = "yeah, we don't have images because Edmund and Nicalis haven't shared them yet lol";
    expect(drawn).toContain(`<title>${said}</title>`);
    expect(screen.getByRole("img", { name: said })).toHaveAttribute("src", "/sprites/boss-badge.svg");
  });

  it("are offered by the strategies, and in the footer of every page", () => {
    open("/strategies");
    expect(hrefs(words.more)).toEqual(["/rooms", "/bosses", "/challenges"]);
    const more = within(screen.getByRole("navigation", { name: "More pages" }));
    for (const section of GUIDE_SECTIONS) {
      expect(more.getByRole("link", { name: words[section].link })).toHaveAttribute("href", `/${section}`);
    }
  });
});

describe("a guide", () => {
  it("says how a boss attacks, how to beat it, what helps and where to go on", async () => {
    open("/bosses/dogma");
    await settle();
    const dogma = guides.bosses.dogma!;
    expect(title()).toBe("Dogma");
    expect(screen.getByText(dogma.short)).toBeInTheDocument();
    expect(facts()).toEqual({ Health: "2400", Where: "Home", "Added in": "Repentance" });
    const parts = Object.entries<string>(words.bosses.parts);
    expect(sections()).toEqual([
      ...parts.map(([, name]) => name), words.helps, words.bosses.avoid, words.see, "More: The last bosses",
    ]);
    for (const [part, name] of parts) expect(lines(name)).toEqual(dogma.parts[part]);
    expect(hrefs(words.helps)).toContain("/items/evil-charm");
    expect(hrefs(words.bosses.avoid)).toEqual(["/items/censer"]);
    expect(hrefs(words.see)).toEqual(dogma.see);
    expect(region(words.see).getByRole("link", { name: "The Beast" })).toHaveAttribute("href", "/bosses/the-beast");
    expect(hrefs("More: The last bosses")).not.toContain("/bosses/dogma");
    expect(screen.getByRole("link", { name: /^Dogma \(revision \d+\)$/ })).toBeInTheDocument();
  });

  it("says who plays a challenge, with what, and what winning unlocks", async () => {
    open("/challenges/darkness-falls");
    await settle();
    expect(screen.getByText("Challenge 4")).toBeInTheDocument();
    expect(facts()).toMatchObject({ "You play as": "Eve", Goal: "Satan", Unlocks: "Rune of Dagaz" });
    expect(screen.getByRole("link", { name: "Rune of Dagaz" })).toHaveAttribute("href", "/unlocks#achievement-92");
    const start = guides.challenges["darkness-falls"]!.start!.items!;
    expect(region(words.start).getAllByRole("link")).toHaveLength(start.length);
    expect(sections()[0]).toBe(words.start);
  });

  it("draws the numbers a room is about as a table", async () => {
    open("/rooms/sacrifice-room");
    await settle();
    const { title: name, head, rows } = guides.rooms["sacrifice-room"]!.table!;
    const table = within(region(name).getByRole("table"));
    expect(table.getAllByRole("columnheader").map((th) => th.textContent)).toEqual(head);
    expect(table.getAllByRole("cell").map((td) => td.textContent)).toEqual(rows.flat());
  });

  it("leaves out what there is nothing to say about", async () => {
    open("/challenges/pitch-black");
    await settle();
    expect(sections()).not.toContain(words.start);
    expect(sections()).not.toContain(words.challenges.avoid);
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("before the file arrives", () => {
  it("shows the whole guide the server sent with the page", async () => {
    const arrive = hold();
    sent("bosses", "hush");
    open("/bosses/hush");
    const before = document.querySelector("main")!.innerHTML;
    expect(before).toContain(guides.bosses.hush!.parts.beat![0]);
    expect(screen.queryByRole("status")).toBeNull();
    await arrive();
    expect(document.querySelector("main")!.innerHTML).toBe(before);
  });

  it("waits on a page reached inside the app, and never shows the last page's guide there", async () => {
    const arrive = hold();
    sent("bosses", "hush");
    open("/bosses/hush");
    fireEvent.click(region("More: The last bosses").getByRole("link", { name: "Mother" }));
    expect(title()).toBe("Mother");
    expect(screen.getByRole("status")).toHaveTextContent(words.loading);
    expect(screen.queryByText(guides.bosses.hush!.short)).toBeNull();
    await arrive();
    expect(screen.getByText(guides.bosses.mother!.short)).toBeInTheDocument();
  });

  it("keeps the heading and the way on, and says so, when the file can't be fetched", async () => {
    vi.spyOn(guidesModule, "loadGuides").mockRejectedValue(new Error("offline"));
    open("/bosses/hush");
    await settle();
    expect(screen.getByRole("status")).toHaveTextContent(words.failed);
    expect(title()).toBe("Hush");
    expect(hrefs("More: The last bosses")).toContain("/bosses/mother");
  });
});

it.each(GUIDE_SECTIONS)("draws every page of the %s whole", async (section) => {
  await guidesModule.loadGuides();
  const errors = vi.spyOn(console, "error");
  for (const { slug } of gameData.guides[section]) {
    const page = open(`/${section}/${slug}`);
    await settle();
    const guide = guides[section][slug]!;
    const drawn = [...document.querySelectorAll(".page .strategy-lines li")].map((li) => li.textContent);
    expect(drawn, slug).toEqual(Object.keys(words[section].parts).flatMap((part) => guide.parts[part] ?? []));
    page.unmount();
  }
  expect(errors).not.toHaveBeenCalled(); // no two alike keys, no missing name
});

it.each(["/rooms/room", "/bosses/nobody", "/challenges/35"])("answers %s with the not-found page", (path) => {
  open(path);
  expect(title()).toBe(pageContent.notFound.h1);
});
