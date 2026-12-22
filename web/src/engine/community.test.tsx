import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import synergiesJson from "@data/synergies.json";
import { afterEach, describe, expect, it, vi } from "vitest";
import { COMMUNITY_ELEMENT_ID, communitySynergies, gameData, readCommunity } from "./data";
import type { Item } from "./types";

// Two items no curated synergy uses. Picked, not named: the weekly fold can give any named item a synergy.
const written = new Set(gameData.synergies.flatMap((s) => s.itemIds));
const [ONE, TWO] = gameData.items.filter((i) => !written.has(i.id)) as [Item, Item];

const LIVE = {
  id: "community-7",
  itemIds: [ONE.id, TWO.id],
  trinketIds: [],
  characterSlugs: [],
  rating: "A",
  description: "The Sad Onion's tears, three at a time.",
};

/** Put the server's data block in the page, as api/app/community.py does. */
function serverList(rows: unknown, raw?: string) {
  const el = document.createElement("script");
  el.type = "application/json";
  el.id = COMMUNITY_ELEMENT_ID;
  el.textContent = raw ?? JSON.stringify(rows);
  document.head.append(el);
}

afterEach(() => {
  document.getElementById(COMMUNITY_ELEMENT_ID)?.remove();
  vi.resetModules();
});

describe("community synergies from the page", () => {
  it("keeps what fits the roster and drops anything malformed", () => {
    const out = communitySynergies(
      [
        LIVE,
        { ...LIVE, id: "community-8", itemIds: [ONE.id, 999999], characterSlugs: ["azazel", "nobody"] },
        { ...LIVE, id: "community-9", itemIds: [999999] },
        { ...LIVE, rating: "Z" },
        { ...LIVE, description: 5 },
        null,
        "junk",
      ],
      gameData,
    );
    expect(out).toEqual([
      { ...LIVE, community: true },
      { ...LIVE, id: "community-8", itemIds: [ONE.id], characterSlugs: ["azazel"], community: true },
    ]);
    expect(communitySynergies({ not: "a list" }, gameData)).toEqual([]);
  });

  it("reads nothing when the page has no list, or a broken one", () => {
    expect(readCommunity()).toEqual([]);
    serverList(null, "{not json");
    expect(readCommunity()).toEqual([]);
    expect(readCommunity(undefined)).toEqual([]);
  });

  it("adds them to the builder, after the curated list, marked Community", async () => {
    serverList([LIVE]);
    const [{ App }, data] = await Promise.all([import("../App"), import("./data")]);
    expect(data.gameData.synergies.at(-1)).toMatchObject({ id: "community-7", community: true });
    expect(data.gameData.synergies).toHaveLength(synergiesJson.length + 1);

    render(
      <MemoryRouter initialEntries={[`/?i=${ONE.id}.${TWO.id}`]}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "1 synergy" })).toBeInTheDocument();
    const card = screen.getByText("The Sad Onion's tears, three at a time.").closest("article")!;
    expect(within(card).getByText("Community")).toBeInTheDocument();

    // The browser counts it as the server does (api/tests/test_community.py): the item has a synergy now.
    cleanup();
    render(
      <MemoryRouter initialEntries={[`/items/${ONE.slug}`]}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 2, name: `1 synergy with ${ONE.name}` })).toBeInTheDocument();
  });
});
