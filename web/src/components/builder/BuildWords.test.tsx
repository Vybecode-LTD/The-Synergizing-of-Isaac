import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import detailsJson from "@data/details.json";
import { App } from "../../App";
import { gameData } from "../../engine/data";
import * as detailsModule from "../../engine/details";
import type { Details } from "../../engine/details";
import { resetDetails } from "../../hooks/useDetails";
import { pageContent } from "../../seo";

// dev plans/contracts/game-lines-and-lookups.md, parts A and B: the game's lines in the builder.
const details = detailsJson as unknown as Details;

function open(path: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
}

/** The chunk, held back until the test lets it arrive. */
function heldBack() {
  let arrive!: () => Promise<void>;
  const promise = new Promise<Details>((resolve) => {
    arrive = () =>
      act(async () => {
        resolve(details);
        await promise;
      });
  });
  const load = vi.spyOn(detailsModule, "loadDetails").mockReturnValue(promise);
  return { load, arrive };
}

/** Let the chunk arrive (or fail) and the page settle. */
const settle = () => act(async () => void (await detailsModule.loadDetails().catch(() => undefined)));
const offline = () => vi.spyOn(detailsModule, "loadDetails").mockRejectedValue(new Error("offline"));

const toggle = (name = "What each one does") => screen.getByRole("button", { name });
const words = () => screen.getByRole("list", { name: "What each pickup does" });
const wordRows = () => [...words().querySelectorAll<HTMLElement>(".build-words__row")];
const wordRow = (name: string) => wordRows().find((row) => within(row).queryByRole("link", { name }))!;
const said = (row: HTMLElement) => [...row.querySelectorAll(".game-lines > li")].map((line) => line.textContent);
const picker = () => screen.getByRole("combobox", { name: "Add an item or trinket" });
const option = (name: string) =>
  screen.getAllByRole("option").find((o) => o.querySelector(".picker__name")?.textContent === name);
const secondLine = (name: string) => option(name)?.querySelector(".picker__effect")?.textContent;

const BRIMSTONE_SHORT = gameData.itemById.get(118)!.effect;
const BRIMSTONE_SAYS = details.items["118"]!.lines!;
const TAMMY_SHORT = gameData.itemById.get(38)!.effect;
const TAMMY_SAYS = details.items["38"]!.lines!;

beforeEach(() => resetDetails());
afterEach(() => vi.restoreAllMocks());

describe("what each one does, under the shelf", () => {
  it("is closed until pressed, and only then asks for the game's lines", async () => {
    const { load, arrive } = heldBack();
    const user = open("/?i=118.38");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "What each pickup does" })).not.toBeInTheDocument();
    expect(load).not.toHaveBeenCalled();

    await user.click(toggle());
    const button = toggle("Hide what each one does");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveAttribute("aria-controls", words().id);
    expect(load).toHaveBeenCalledTimes(1);
    // Until the lines arrive each pickup has its short line, so the list is never empty.
    expect(said(wordRow("Brimstone"))).toEqual([BRIMSTONE_SHORT]);
    expect(said(wordRow("Tammy's Head"))).toEqual([TAMMY_SHORT]);

    await arrive();
    expect(said(wordRow("Brimstone"))).toEqual(BRIMSTONE_SAYS);
    expect(said(wordRow("Tammy's Head"))).toEqual(TAMMY_SAYS);
    expect(BRIMSTONE_SAYS).not.toContain(BRIMSTONE_SHORT);
    expect(within(wordRow("Brimstone")).getByRole("link", { name: "Brimstone" })).toHaveAttribute("href", "/items/brimstone");
    expect(wordRow("Brimstone").querySelector(".sprite")).not.toBeNull();
  });

  it("closes again", async () => {
    const user = open("/?i=118.38");
    await user.click(toggle());
    await settle();
    await user.click(toggle("Hide what each one does"));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "What each pickup does" })).not.toBeInTheDocument();
    expect(document.querySelector(".build-words__row")).toBeNull();
  });

  it("lists the shelf in its own order: what the character starts with, the items, the trinkets", async () => {
    const magdalene = gameData.characterBySlug.get("magdalene")!;
    const starts = magdalene.startingItems!.map((id) => gameData.itemById.get(id)!.name);
    const trinket = gameData.trinketById.get(1)!;
    expect(starts.length).toBeGreaterThan(0);
    const user = open("/?c=magdalene&i=118.38&t=1");
    await user.click(toggle());
    await settle();
    const listed = wordRows().map((row) => within(row).getByRole("link").textContent);
    expect(listed).toEqual([...starts, "Brimstone", "Tammy's Head", trinket.name]);
    expect(within(wordRow(trinket.name)).getByRole("link")).toHaveAttribute("href", `/trinkets/${trinket.slug}`);
    expect(said(wordRow(trinket.name))).toEqual(details.trinkets["1"]!.lines);
    // The same pickups, in the same order, as the shelf above it.
    const shelf = [...screen.getByRole("list", { name: "Your build" }).querySelectorAll(".pedestal__name")];
    expect(shelf.map((name) => name.textContent)).toEqual([magdalene.name, ...listed]);
  });

  it("says the short line where the game has no line, and the page's own words where there is neither", async () => {
    // Raw Liver has a short line and no game line; Breakfast and Whip Worm have neither.
    for (const id of [16, 25]) expect(details.items[String(id)]?.lines).toBeUndefined();
    expect(details.trinkets).not.toHaveProperty("27");
    const user = open("/?i=16.25&t=27");
    await user.click(toggle());
    await settle();
    expect(said(wordRow("Raw Liver"))).toEqual([gameData.itemById.get(16)!.effect]);
    expect(said(wordRow("Breakfast"))).toEqual([`${pageContent.fallbacks.itemEffect}.`]);
    expect(said(wordRow(gameData.trinketById.get(27)!.name))).toEqual([`${pageContent.fallbacks.trinketEffect}.`]);
  });

  it("keeps the short lines when the descriptions can't be fetched", async () => {
    offline();
    const user = open("/?i=118.38");
    await user.click(toggle());
    await settle();
    expect(said(wordRow("Brimstone"))).toEqual([BRIMSTONE_SHORT]);
    expect(said(wordRow("Tammy's Head"))).toEqual([TAMMY_SHORT]);
  });

  it("is not there for a shelf with no pickup", () => {
    open("/");
    expect(screen.queryByRole("button", { name: "What each one does" })).not.toBeInTheDocument();
    expect(document.querySelector(".build-words")).toBeNull();
  });

  it("is there for a character who starts with an item", async () => {
    const user = open("/?c=magdalene");
    await user.click(toggle());
    await settle();
    expect(wordRows()).toHaveLength(gameData.characterBySlug.get("magdalene")!.startingItems!.length);
  });

  it("is not there for a character who starts with none", () => {
    expect(gameData.characterBySlug.get("isaac")!.startingItems ?? []).toHaveLength(0);
    open("/?c=isaac");
    expect(screen.queryByRole("button", { name: "What each one does" })).not.toBeInTheDocument();
  });
});

describe("the search box and the game's lines", () => {
  it("asks for them at its first focus, not before", async () => {
    const { load } = heldBack();
    const user = open("/");
    expect(load).not.toHaveBeenCalled();
    await user.click(picker());
    expect(load).toHaveBeenCalledTimes(1);
    await user.tab();
    await user.click(picker());
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("finds a pickup by what the game says and shows the line that answered first", async () => {
    // A Pony's name and short line say neither word; the second of its four game lines says both.
    const pony = gameData.itemById.get(130)!;
    const lines = details.items["130"]!.lines!;
    expect(`${pony.name} ${pony.effect}`.toLowerCase()).not.toMatch(/invulnerable|dashing/);
    expect(lines[1]).toBe("Isaac is invulnerable and deals contact damage while dashing");
    const user = open("/");
    await user.click(picker());
    await settle();
    await user.type(picker(), "invulnerable dashing");
    expect(option("A Pony")).toBeDefined();
    expect(secondLine("A Pony")).toBe([lines[1], lines[0], lines[2], lines[3]].join(" · "));
    await user.keyboard("{Enter}");
    expect(within(screen.getByRole("list", { name: "Your build" })).getAllByRole("link")).toHaveLength(1);
  });

  it("shows a row's game lines in place of its short line, and the short line where the game has none", async () => {
    const user = open("/");
    await user.click(picker());
    await settle();
    await user.type(picker(), "brimst");
    expect(secondLine("Brimstone")).toBe(BRIMSTONE_SAYS.join(" · "));
    await user.clear(picker());
    await user.type(picker(), "raw liver");
    expect(secondLine("Raw Liver")).toBe(gameData.itemById.get(16)!.effect);
  });

  it("works as it did when the descriptions can't be fetched", async () => {
    offline();
    const user = open("/");
    await user.click(picker());
    await settle();
    await user.type(picker(), "invulnerable dashing");
    expect(screen.getByText(/^Nothing called “invulnerable dashing”\./)).toBeInTheDocument();
    await user.clear(picker());
    await user.type(picker(), "brimst");
    expect(secondLine("Brimstone")).toBe(BRIMSTONE_SHORT);
    await user.keyboard("{Enter}");
    expect(within(screen.getByRole("list", { name: "Your build" })).getByRole("link", { name: "Brimstone" })).toBeInTheDocument();
  });

  it("finds the same pickup before the lines arrive as after, by its name", async () => {
    const { arrive } = heldBack();
    const user = open("/");
    await user.type(picker(), "brimst");
    expect(secondLine("Brimstone")).toBe(BRIMSTONE_SHORT);
    await arrive();
    expect(secondLine("Brimstone")).toBe(BRIMSTONE_SAYS.join(" · "));
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
  });
});

describe("a choice card and the game's lines", () => {
  const choicePicker = () => screen.getByRole("combobox", { name: "Add a pickup you could take" });
  const choice = (name: string) => within(screen.getByRole("list", { name: "Your choices" })).getByRole("listitem", { name });
  const gameSays = (name: string) => within(choice(name)).queryByRole("list", { name: `What the game says about ${name}` });

  it("lists what the game says, and the short line until it arrives", async () => {
    const { arrive } = heldBack();
    const user = open("/?i=118");
    await user.type(choicePicker(), "tammy");
    await user.keyboard("{Enter}");
    expect(within(choice("Tammy's Head")).getByText(TAMMY_SHORT)).toBeInTheDocument();
    expect(gameSays("Tammy's Head")).toBeNull();

    await arrive();
    expect(within(gameSays("Tammy's Head")!).getAllByRole("listitem").map((line) => line.textContent)).toEqual(TAMMY_SAYS);
    expect(within(choice("Tammy's Head")).queryByText(TAMMY_SHORT)).not.toBeInTheDocument();
  });

  it("keeps the short line for a pickup the game gives no line", async () => {
    const user = open("/?i=118");
    await user.type(choicePicker(), "raw liver");
    await user.keyboard("{Enter}");
    await settle();
    expect(within(choice("Raw Liver")).getByText(gameData.itemById.get(16)!.effect)).toBeInTheDocument();
    expect(gameSays("Raw Liver")).toBeNull();
  });
});
