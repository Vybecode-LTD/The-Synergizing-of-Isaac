import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import strategiesJson from "@data/strategies.json";
import { App } from "../App";
import { gameData } from "../engine/data";
import * as strategiesModule from "../engine/strategies";
import { type CharacterStrategy, PAGE_STRATEGIES_ELEMENT_ID, type Strategies } from "../engine/strategies";
import { resetStrategies } from "../hooks/useStrategies";
import { pageContent } from "../seo";

// dev plans/contracts/strategies.md: the list, a page for each character and a page for each path.
const strategies = strategiesJson as unknown as Strategies;
const azazel = strategies.characters.azazel as CharacterStrategy;
const words = pageContent.strategyWords;

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

/** Let the chunk arrive (or fail) and the page settle. */
const settle = () => act(async () => void (await strategiesModule.loadStrategies().catch(() => undefined)));
const offline = () => vi.spyOn(strategiesModule, "loadStrategies").mockRejectedValue(new Error("offline"));

/** Hold the chunk back: what is on the page meanwhile came with the page. */
function hold() {
  let arrive!: () => void;
  const held = new Promise<Strategies>((resolve) => (arrive = () => resolve(strategies)));
  vi.spyOn(strategiesModule, "loadStrategies").mockReturnValue(held);
  return () => act(async () => (arrive(), void (await held)));
}

/** Put a path's block in the page as the server does (strategies_tag), and the address bar where that page is. */
function sentPath(slug: string) {
  const path = `/strategies/${slug}`;
  window.history.replaceState(null, "", path);
  const el = document.createElement("script");
  el.type = "application/json";
  el.id = PAGE_STRATEGIES_ELEMENT_ID;
  el.setAttribute("data-path", path);
  const notes = Object.entries(strategies.characters).map(([who, entry]) => [who, { paths: { [slug]: entry.paths[slug] } }]);
  el.textContent = JSON.stringify({ paths: { [slug]: strategies.paths[slug] }, characters: Object.fromEntries(notes) });
  document.head.append(el);
}

const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const sections = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const notes = () => [...document.querySelectorAll<HTMLElement>(".strategy-note")];
const note = (name: string) => notes().find((n) => within(n).queryByRole("link", { name }))!;
const names = () => notes().map((n) => n.querySelector(".name-link")?.textContent);
const hrefs = (region: HTMLElement) => within(region).getAllByRole("link").map((a) => a.getAttribute("href"));

beforeEach(() => resetStrategies());
afterEach(() => {
  vi.restoreAllMocks();
  document.getElementById(PAGE_STRATEGIES_ELEMENT_ID)?.remove();
  window.history.replaceState(null, "", "/");
});

describe("the list of strategies", () => {
  it("leads to all ten paths and all 34 characters, and asks for no strategy itself", () => {
    const load = vi.spyOn(strategiesModule, "loadStrategies");
    open("/strategies");
    expect(title()).toBe("Strategies");
    expect(sections()).toEqual(["Pick a path", "Pick a character", "Pick a tainted character", "More guides"]);
    expect(hrefs(screen.getByRole("region", { name: "Pick a path" }))).toEqual(
      gameData.paths.map((p) => `/strategies/${p.slug}`),
    );
    const characters = ["Pick a character", "Pick a tainted character"].flatMap((name) => hrefs(screen.getByRole("region", { name })));
    expect(characters).toEqual(gameData.characters.map((c) => `/strategies/${c.slug}`));
    expect(load).not.toHaveBeenCalled();
  });

  it("is in the menu, marked as where you are on its own pages too", async () => {
    open("/strategies/mother");
    await settle();
    const menu = screen.getByRole("navigation", { name: "Main" });
    expect(within(menu).getByRole("link", { name: "Strategies" })).toHaveAttribute("aria-current", "page");
  });
});

describe("a character's strategy", () => {
  it("says what goes well and wrong, how to play them, and what to do on every path", async () => {
    open("/strategies/azazel");
    await settle();
    const entry = azazel;
    expect(title()).toBe("How to win as Azazel");
    expect(screen.getByText(entry.short)).toBeInTheDocument();
    expect(sections()).toEqual(["What goes well", "What goes wrong", "Ways to play Azazel", "Azazel on every path"]);
    for (const [name, lines] of [["What goes well", entry.strengths], ["What goes wrong", entry.dangers]] as const) {
      const found = within(screen.getByRole("region", { name })).getAllByRole("listitem");
      expect(found.map((li) => li.textContent)).toEqual(lines);
    }
    const ways = screen.getByRole("region", { name: "Ways to play Azazel" });
    expect(within(ways).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(entry.approaches.map((a) => a.name));
    expect(within(ways).getByRole("link", { name: "Tiny Planet" })).toHaveAttribute("href", "/items/tiny-planet");
    expect(names()).toEqual(gameData.paths.map((p) => p.name));
    expect(screen.getByRole("link", { name: "About Azazel" })).toHaveAttribute("href", "/characters/azazel");
    expect(document.title).toBe("How to Win as Azazel: Binding of Isaac Strategy | isaac.toys");
  });

  it("marks a path that suits them, says what it unlocks, and leads to it", async () => {
    open("/strategies/azazel");
    await settle();
    const mother = note("Mother");
    expect(mother).toHaveTextContent(azazel.paths.mother!);
    expect(within(mother).getByText("Good match")).toBeInTheDocument();
    expect(within(mother).getByRole("link", { name: "Mother" })).toHaveAttribute("href", "/strategies/mother");
    expect(within(mother).getByText(/^Unlocks:/)).toHaveTextContent(/^Unlocks: Devil's Crown$/);
    expect(note("Cathedral and the Chest")).toHaveTextContent("Unlocks: Satanic Bible (Isaac), Abaddon (???)");
    // Neither mark, where the data gives none.
    expect(within(note("Hush")).queryByText(/Good match|Hard going/)).toBeNull();
  });

  it("gives a tainted character no unlock for Mom's Heart, because the game has none", async () => {
    open("/strategies/tainted-lost");
    await settle();
    expect(note("Mom's Heart")).not.toHaveTextContent("Unlocks");
    expect(within(note("Mega Satan")).getByText("Hard going")).toBeInTheDocument();
  });

  it("is reached from the character's own page", () => {
    open("/characters/azazel");
    expect(screen.getByRole("link", { name: "How to win as Azazel" })).toHaveAttribute("href", "/strategies/azazel");
  });
});

describe("a path's strategy", () => {
  it("says how to get there, how the fight goes, what helps, and what each character should do", async () => {
    open("/strategies/the-beast");
    await settle();
    const entry = strategies.paths["the-beast"]!;
    expect(title()).toBe("How to beat Dogma and The Beast");
    expect(sections()).toEqual([
      "Getting there", "The fight", "Worth knowing", "What helps", "What to leave alone",
      "The Beast as each character", "The Beast as each tainted character",
    ]);
    const lines = within(screen.getByRole("region", { name: "The fight" })).getAllByRole("listitem");
    expect(lines.map((li) => li.textContent)).toEqual(entry.fight);
    const helps = hrefs(screen.getByRole("region", { name: "What helps" }));
    expect(helps).toEqual(expect.arrayContaining(["/items/plan-c", "/trinkets/broken-padlock", "/cards/era-walk"]));
    expect(hrefs(screen.getByRole("region", { name: "What to leave alone" }))[0]).toBe("/items/ipecac");
    expect(names()).toEqual(gameData.characters.map((c) => c.name));
    expect(note("Azazel")).toHaveTextContent(azazel.paths["the-beast"]!);
  });

  it("has no list of what to leave alone where there is nothing to say", async () => {
    open("/strategies/boss-rush");
    await settle();
    expect(sections()).not.toContain("What to leave alone");
    expect(sections()).toContain("What helps");
  });
});

describe("before the file arrives", () => {
  it("shows everything the server sent with a path's page at once", async () => {
    const arrive = hold();
    sentPath("mother");
    open("/strategies/mother");
    expect(notes()).toHaveLength(34);
    expect(screen.queryByText(words.loading)).toBeNull();
    const before = document.querySelector("main")!.innerHTML;
    await arrive();
    // Only what the block above leaves out (which paths suit whom) may still come.
    expect(notes()).toHaveLength(34);
    expect(before).toContain(strategies.paths.mother!.short);
  });

  it("does not take a path's page for a character's own", async () => {
    // The path's page was sent one note for each character. Azazel's page needs the rest of his entry, and the
    // address bar still says /strategies/mother as his page first draws: a router that lags must not matter.
    const arrive = hold();
    sentPath("mother");
    open("/strategies/mother");
    fireEvent.click(within(note("Azazel")).getByRole("link", { name: "Azazel" }));
    expect(title()).toBe("How to win as Azazel");
    expect(screen.getByRole("status")).toHaveTextContent(words.loading);
    expect(notes()).toHaveLength(0);
    await arrive();
    expect(notes()).toHaveLength(10);
    expect(screen.queryByText(words.loading)).toBeNull();
  });

  it("keeps the heading and the way on, and says so, when the file can't be fetched", async () => {
    offline();
    open("/strategies/azazel");
    expect(screen.getByRole("status")).toHaveTextContent(words.loading);
    await settle();
    expect(screen.getByRole("status")).toHaveTextContent(words.failed);
    expect(title()).toBe("How to win as Azazel");
    expect(screen.getByRole("link", { name: "About Azazel" })).toBeInTheDocument();
  });
});

it("draws every one of the 44 pages whole", async () => {
  await strategiesModule.loadStrategies();
  for (const { slug } of [...gameData.paths, ...gameData.characters]) {
    const page = open(`/strategies/${slug}`);
    await settle();
    expect(notes(), slug).toHaveLength(slug in strategies.paths ? 34 : 10);
    expect(notes().every((n) => (n.querySelector(".strategy-note__text")?.textContent ?? "") !== ""), slug).toBe(true);
    page.unmount();
  }
});

it("answers an address that is neither a character nor a path with the not-found page", () => {
  open("/strategies/the-void");
  expect(title()).toBe(pageContent.notFound.h1);
  expect(notes()).toHaveLength(0);
});
