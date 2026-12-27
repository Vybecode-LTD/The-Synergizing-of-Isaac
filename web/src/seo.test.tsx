import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { gameData } from "./engine/data";
import { synergiesFor } from "./engine/synergy";
import { describePage } from "./seo";

/** The browser's half of the 2026-12-16 SEO session (dev plans/seo-2026-12-16.md); api/tests/test_seo.py has the server's. */

function open(path: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
}

const fact = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling?.textContent;

describe("titles and descriptions", () => {
  it("never promises synergies a page does not have", () => {
    const pages = [
      ...gameData.items.map((r) => ({ path: `/items/${r.slug}`, n: synergiesFor("item", r.id, gameData.synergies).length })),
      ...gameData.trinkets.map((r) => ({
        path: `/trinkets/${r.slug}`,
        n: synergiesFor("trinket", r.id, gameData.synergies).length,
      })),
      ...gameData.characters.map((r) => ({
        path: `/characters/${r.slug}`,
        n: synergiesFor("character", r.slug, gameData.synergies).length,
      })),
    ];
    expect(pages.filter((p) => p.n === 0).length).toBeGreaterThan(600);
    for (const { path, n } of pages) {
      const { title, description } = describePage(path);
      expect(title.includes("Synergies"), title).toBe(n > 0);
      expect(description).not.toMatch(/\b0 (known|character-only)|\{/);
      expect([...title].length, title).toBeLessThanOrEqual(60);
      expect([...description].length, description).toBeLessThanOrEqual(160);
    }
  });
});

describe("the page's own address", () => {
  beforeEach(() => {
    document.head.innerHTML =
      '<link rel="canonical" href="https://isaac.toys/items/brimstone"><meta property="og:url" content="https://isaac.toys/items/brimstone">';
  });
  afterEach(() => {
    document.head.innerHTML = "";
  });
  const canonical = () => document.querySelector('link[rel="canonical"]')?.getAttribute("href");

  it("follows the visitor from page to page", async () => {
    const user = open("/items/brimstone");
    await user.click(screen.getByRole("link", { name: "Trinkets" }));
    expect(canonical()).toBe("https://isaac.toys/trinkets");
    expect(document.querySelector('meta[property="og:url"]')?.getAttribute("content")).toBe("https://isaac.toys/trinkets");
    await user.click(screen.getByRole("link", { name: "Builder" }));
    expect(canonical()).toBe("https://isaac.toys/");
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  });

  it("is gone on a page that does not exist, and back on the next one", async () => {
    const user = open("/items/nope");
    expect(canonical()).toBeUndefined();
    await user.click(screen.getByRole("link", { name: "Characters" }));
    expect(canonical()).toBe("https://isaac.toys/characters");
  });
});

describe("links between pages", () => {
  const more = (name: string) => {
    const heading = screen.getByRole("heading", { level: 2, name });
    return within(heading.closest("section")!)
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
  };

  it("offers six more items from an item's main pool, and never the item itself", () => {
    open("/items/brimstone");
    const links = more("More Devil Room items");
    expect(links).toHaveLength(6);
    expect(links).not.toContain("/items/brimstone");
    for (const href of links) {
      expect(gameData.itemBySlug.get(href!.replace("/items/", ""))?.pools).toContain("devil");
    }
  });

  it("offers the trinkets beside a trinket, moved along at the start of the list", () => {
    open("/trinkets/swallowed-penny");
    const first = gameData.trinkets.slice(1, 7).map((t) => `/trinkets/${t.slug}`);
    expect(more("More trinkets")).toEqual(first);
  });

  it("and at its end", () => {
    open(`/trinkets/${gameData.trinkets.at(-1)!.slug}`);
    expect(more("More trinkets")).toEqual(gameData.trinkets.slice(-7, -1).map((t) => `/trinkets/${t.slug}`));
  });

  it("keeps crawlers out of builder addresses, which are all copies of the home page", () => {
    open("/items/brimstone");
    const builds = screen.getAllByRole("link", { name: "Open in builder" });
    expect(builds.length).toBeGreaterThan(10);
    for (const link of builds) expect(link).toHaveAttribute("rel", "nofollow");
  });

  it("does the same for the examples on the home page", () => {
    open("/");
    expect(screen.getByRole("link", { name: /Brimstone \+ Tammy's Head/ })).toHaveAttribute("rel", "nofollow");
  });
});

describe("what a page says", () => {
  it("gives an item's and a trinket's number in the game", () => {
    open("/items/brimstone");
    expect(fact("Item ID")).toBe("118");
  });

  it("gives a trinket's", () => {
    open("/trinkets/swallowed-penny");
    expect(fact("Trinket ID")).toBe("1");
  });

  it("puts a heading between the list's title and its cards", () => {
    open("/synergies");
    expect(screen.getByRole("heading", { level: 2, name: "Every synergy, strongest first" })).toBeInTheDocument();
  });

  it("names its maker on the About page", () => {
    open("/about");
    const section = screen.getByRole("region", { name: "Who makes isaac.toys?" });
    expect(within(section).getByRole("heading", { level: 2 })).toHaveTextContent("Who makes isaac.toys?");
    expect(within(section).getByRole("link", { name: "CarbonDSP" })).toHaveAttribute("href", "https://carbondsp.com/");
  });
});
