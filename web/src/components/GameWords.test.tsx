import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import detailsJson from "@data/details.json";
import { App } from "../App";
import * as detailsModule from "../engine/details";
import { PAGE_DETAILS_ELEMENT_ID } from "../engine/details";
import { gameData } from "../engine/data";
import { resetDetails } from "../hooks/useDetails";
import { pageContent } from "../seo";
import spriteConfig from "../../sprite-config.json";

// dev plans/contracts/game-descriptions.md, section 5
function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

const HEADING = "What the game says";
const words = () => screen.findByRole("region", { name: HEADING });
const row = (within_: HTMLElement, label: string) =>
  within(within_).getByText(label, { selector: "dt, dt *" }).closest<HTMLElement>(".game-note")!;
/** Which picture a row has: its sheet and its cell, a portrait's file, and whether it is on gold. */
const picture = (row_: HTMLElement) => {
  const chip = row_.querySelector<HTMLElement>("dt .game-note__picture")!;
  const sprite = chip.querySelector<HTMLElement>(".sprite");
  const [x, y] = ["--sprite-x", "--sprite-y"].map((name) => Number(sprite?.style.getPropertyValue(name)));
  return {
    sheet: sprite?.dataset.kind,
    index: sprite ? x! + y! * spriteConfig.columns : undefined,
    portrait: chip.querySelector("img")?.getAttribute("src"),
    golden: chip.dataset.golden === "true",
  };
};
/** The site's own pictures come after the types of card on their sheet. */
const ownPicture = (name: string) => Object.keys(pageContent.cardTypes).length + spriteConfig.pictures.indexOf(name);
/** Let the details arrive (or fail) and the page settle. */
const settle = () => act(async () => void (await detailsModule.loadDetails().catch(() => undefined)));

beforeEach(() => resetDetails());
afterEach(() => {
  vi.restoreAllMocks();
  document.getElementById(PAGE_DETAILS_ELEMENT_ID)?.remove();
});

describe("what the game says, on an item's page", () => {
  it("shows the game's lines, the ones that need a condition, the Abyss locust and where they come from", async () => {
    open("/items/the-inner-eye");
    // The page stands before the descriptions arrive; they load in a chunk of their own.
    expect(screen.getByRole("heading", { level: 1, name: "The Inner Eye" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: HEADING })).not.toBeInTheDocument();

    const section = await words();
    expect(within(section).getByRole("heading", { level: 2, name: HEADING })).toBeInTheDocument();
    expect(within(section).getByText("Fires 3 tears in a cone shape")).toBeInTheDocument();
    expect(within(row(section, "With another copy")).getByText("Fires 1 additional tear")).toBeInTheDocument();
    const locust = row(section, "Abyss locust");
    // The label opens the list of every item's locust (dev plans/contracts/game-lines-and-lookups.md).
    expect(within(locust).getByRole("link", { name: "Abyss locust" })).toHaveAttribute("href", "/abyss-locusts");
    expect(within(locust).getByText("x3 locusts 1.5x Isaac's damage")).toBeInTheDocument();
    expect(
      within(section).getByText(
        `The game’s own description lines, as of Repentance+ ${detailsJson.version}. A number can differ in Repentance.`,
      ),
    ).toBeInTheDocument();
    // A passive item makes no wisp.
    expect(within(section).queryByText("Book of Virtues wisp")).not.toBeInTheDocument();
    // It sits above the synergies.
    const synergies = document.getElementById("item-synergies")!;
    expect(section.compareDocumentPosition(synergies) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("links an active item's wisp to the list of every wisp", async () => {
    open("/items/the-d6");
    const wisp = row(await words(), "Book of Virtues wisp");
    expect(within(wisp).getByRole("link", { name: "Book of Virtues wisp" })).toHaveAttribute(
      "href",
      "/book-of-virtues-wisps",
    );
    expect(within(wisp).getByText(detailsJson.items["105"].wisp[0]!)).toBeInTheDocument();
  });

  it("links both lists from Abyss's own page too", async () => {
    open("/items/abyss");
    const section = await words();
    expect(within(row(section, "Abyss locust")).getByRole("link")).toHaveAttribute("href", "/abyss-locusts");
    expect(within(section).getByRole("link", { name: "Book of Virtues wisp" })).toHaveAttribute(
      "href",
      "/book-of-virtues-wisps",
    );
  });

  it("shows them at once on the next page, without waiting again", async () => {
    const first = open("/items/the-inner-eye");
    await words();
    first.unmount();
    open("/items/the-d6");
    expect(screen.getByRole("region", { name: HEADING })).toBeInTheDocument();
  });

  it("paints the lines the server sent with the page at once, before the file arrives or if it never does", async () => {
    const el = document.createElement("script");
    el.type = "application/json";
    el.id = PAGE_DETAILS_ELEMENT_ID;
    el.textContent = JSON.stringify({
      source: detailsJson.source,
      version: detailsJson.version,
      items: { "2": detailsJson.items["2"] },
      trinkets: {},
      birthright: {},
    });
    document.head.append(el);
    vi.spyOn(detailsModule, "loadDetails").mockRejectedValue(new Error("offline"));

    const first = open("/items/the-inner-eye");
    // No waiting: the first render has them, so nothing below moves later.
    const section = screen.getByRole("region", { name: HEADING });
    expect(within(section).getByText("Fires 3 tears in a cone shape")).toBeInTheDocument();
    expect(within(row(section, "Abyss locust")).getByRole("link")).toHaveAttribute("href", "/abyss-locusts");
    await settle();
    expect(screen.getByRole("region", { name: HEADING })).toBeInTheDocument();

    // They are that page's lines only: another item's page has none until the file arrives.
    first.unmount();
    open("/items/the-d6");
    await settle();
    expect(screen.queryByRole("region", { name: HEADING })).not.toBeInTheDocument();
  });

  it("leaves the page as it was when the descriptions can't be fetched", async () => {
    vi.spyOn(detailsModule, "loadDetails").mockRejectedValue(new Error("offline"));
    open("/items/the-inner-eye");
    await settle();
    expect(screen.getByRole("heading", { level: 1, name: "The Inner Eye" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: HEADING })).not.toBeInTheDocument();
    expect(document.getElementById("item-synergies")).toBeInTheDocument();
  });
});

// dev plans/contracts/layout-polish.md, section 3
describe("the picture beside each of the game's conditions", () => {
  it("is a locust for the Abyss locust, a wisp for the wisp, and the item itself for another copy", async () => {
    const first = open("/items/the-inner-eye");
    const eye = await words();
    expect(picture(row(eye, "Abyss locust"))).toMatchObject({ sheet: "pocket", index: ownPicture("locust") });
    expect(picture(row(eye, "With another copy"))).toMatchObject({
      sheet: "item",
      index: gameData.itemIndex.get(2),
      golden: false,
    });
    first.unmount();
    open("/items/the-d6");
    expect(picture(row(await words(), "Book of Virtues wisp"))).toMatchObject({
      sheet: "pocket",
      index: ownPicture("wisp"),
    });
  });

  it("is the trinket on gold when it is golden, and Mom's Box on gold when it takes both", async () => {
    open("/trinkets/missing-poster");
    const section = await words();
    const poster = gameData.trinketBySlug.get("missing-poster")!.id;
    expect(picture(row(section, "Golden or with Mom's Box"))).toMatchObject({
      sheet: "trinket",
      index: gameData.trinketIndex.get(poster),
      golden: true,
    });
    const box = gameData.items.find((item) => item.name === "Mom's Box")!.id;
    expect(picture(row(section, "Golden and with Mom's Box"))).toMatchObject({
      sheet: "item",
      index: gameData.itemIndex.get(box),
      golden: true,
    });
  });

  it("is the character's portrait, and says nothing to a screen reader", async () => {
    open("/items/birthright");
    const section = await words();
    const azazel = row(section, "As Azazel");
    expect(picture(azazel).portrait).toBe("/sprites/characters/azazel.png");
    expect(within(section).queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("what the game says, on a trinket's page", () => {
  it("shows what changes when the trinket is golden or held with Mom's Box, and no locust", async () => {
    open("/trinkets/missing-poster");
    const section = await words();
    expect(within(section).getByText("A sacrificial offering")).toBeInTheDocument();
    expect(
      within(row(section, "Golden or with Mom's Box")).getByText(
        "66% chance to reveal the location of the super secret room",
      ),
    ).toBeInTheDocument();
    expect(
      within(row(section, "Golden and with Mom's Box")).getByText(
        "100% chance to reveal the location of the super secret room",
      ),
    ).toBeInTheDocument();
    expect(within(section).queryByText("Abyss locust")).not.toBeInTheDocument();
    const synergies = document.getElementById("trinket-synergies")!;
    expect(section.compareDocumentPosition(synergies) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("has no such section for a trinket the game gives no line", async () => {
    const silent = gameData.trinkets.find((trinket) => trinket.id === 27)!;
    expect(detailsJson.trinkets).not.toHaveProperty("27");
    open(`/trinkets/${silent.slug}`);
    await settle();
    expect(screen.getByRole("heading", { level: 1, name: silent.name })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: HEADING })).not.toBeInTheDocument();
  });
});

describe("Birthright, on a character's page", () => {
  it("says what Birthright does for that character and links the list for every character", async () => {
    open("/characters/azazel");
    const line = await screen.findByText("Massively increases the width of Azazel's Brimstone beam");
    const birthright = line.closest<HTMLElement>(".facts__row")!;
    expect(within(birthright).getByRole("link", { name: "Birthright" })).toHaveAttribute("href", "/birthright");
    // It is a row of the character's own facts, not a section of its own.
    expect(birthright.parentElement?.tagName).toBe("DL");
    expect(screen.queryByRole("region", { name: HEADING })).not.toBeInTheDocument();
  });

  it("lists every line when Birthright does more than one thing", async () => {
    const several = Object.entries(detailsJson.birthright).find(([, lines]) => lines.length > 1)!;
    open(`/characters/${several[0]}`);
    const first = await screen.findByText(several[1][0]!);
    const listed = within(first.closest<HTMLElement>(".facts__row")!).getAllByRole("listitem");
    expect(listed.map((item) => item.textContent)).toEqual(several[1]);
  });

  it("says nothing while the descriptions can't be fetched", async () => {
    vi.spyOn(detailsModule, "loadDetails").mockRejectedValue(new Error("offline"));
    open("/characters/azazel");
    await settle();
    expect(screen.getByRole("heading", { level: 1, name: "Azazel" })).toBeInTheDocument();
    expect(screen.queryByText("Birthright", { selector: "dt, dt *" })).not.toBeInTheDocument();
  });
});
