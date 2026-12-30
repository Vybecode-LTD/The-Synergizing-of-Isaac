import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import modsJson from "@data/mods.json";
import { App } from "../App";
import { gameData } from "../engine/data";
import * as modsModule from "../engine/mods";
import { type ModTexts, PAGE_MODS_ELEMENT_ID } from "../engine/mods";
import type { Mod } from "../engine/types";
import { resetMods } from "../hooks/useMods";
import { pageContent } from "../seo";

// dev plans/contracts/mods.md: a list, and a page for each mod with its download.
const texts = modsJson as unknown as ModTexts;
const words = pageContent.modWords;
const [pawnShop, loanShark, muteButton] = gameData.mods as [Mod, Mod, Mod];

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

/** Let the chunk arrive (or fail) and the page settle. */
const settle = () => act(async () => void (await modsModule.loadMods().catch(() => undefined)));

const main = () => within(screen.getByRole("main"));
const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const sections = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const region = (name: string) => within(screen.getByRole("region", { name }));
const lines = (name: string) => region(name).getAllByRole("listitem").map((li) => li.textContent);
const download = () => main().queryByRole("link", { name: /^Download / });
const facts = () =>
  Object.fromEntries([...document.querySelectorAll(".facts dt")].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]));

beforeEach(() => resetMods());
afterEach(() => {
  vi.restoreAllMocks();
  document.getElementById(PAGE_MODS_ELEMENT_ID)?.remove();
  window.history.replaceState(null, "", "/");
  delete pawnShop.workshop;
  delete loanShark.workshop;
});

it("starts from one mod to download and two in testing", () => {
  expect([pawnShop, loanShark, muteButton].map((mod) => [mod.slug, mod.size !== undefined])).toEqual([
    ["pawn-shop", true], ["loan-shark", false], ["mute-button", false],
  ]);
});

describe("the list", () => {
  it("shows every mod, what it does and whether it can be downloaded, and asks for no page's words", () => {
    const load = vi.spyOn(modsModule, "loadMods");
    open("/mods");
    expect(title()).toBe("Mods");
    const tiles = main().getAllByRole("link");
    expect(tiles.map((a) => a.getAttribute("href"))).toEqual(gameData.mods.map((mod) => `/mods/${mod.slug}`));
    gameData.mods.forEach((mod, n) => {
      expect(tiles[n]).toHaveTextContent(mod.name);
      expect(tiles[n]).toHaveTextContent(mod.note);
      expect(tiles[n]!.querySelector(".tag")).toHaveTextContent(mod.size === undefined ? "In testing" : "Ready to download");
      expect(tiles[n]!.querySelector("img")).toHaveAttribute("src", `/sprites/mods/${mod.slug}.png`);
    });
    expect(load).not.toHaveBeenCalled();
  });
});

describe("a mod's page", () => {
  it("offers the download, then says how it works, how to install it and where to report a bug", async () => {
    open("/mods/pawn-shop");
    await settle();
    const text = texts["pawn-shop"]!;
    expect(title()).toBe("Pawn Shop");
    expect(screen.getByText(`Version ${pawnShop.version}`)).toBeInTheDocument();
    expect(screen.getByText(text.short)).toBeInTheDocument();

    // A file to save, at an address of the server's: never a page of the app's.
    expect(download()).toHaveAttribute("href", "/downloads/pawn-shop.zip");
    expect(download()).toHaveAttribute("download");
    expect(screen.getByText(`${Math.round(pawnShop.size! / 1000)} kB zip`)).toBeInTheDocument();
    expect(main().queryByRole("link", { name: words.steam })).toBeNull();

    const updated = new Date(pawnShop.updated!).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    expect(facts()).toEqual({ ...Object.fromEntries(words.facts), Updated: updated });
    expect(sections()).toEqual([
      words.parts.how, "What he pays", words.parts.fine, words.parts.setup, words.parts.quirks,
      words.install, words.bugs, words.credit, words.more,
    ]);
    for (const [part, name] of Object.entries(words.parts)) {
      expect(lines(name)).toEqual(text.parts[part as modsModule.ModPart]);
    }
    expect(region("What he pays").getAllByRole("row")).toHaveLength(6);
    expect(lines(words.install)).toHaveLength(words.steps.length);
    expect(lines(words.install)[3]).toContain("mods\\pawn-shop\\metadata.xml");
    expect(region(words.bugs).getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^https:\/\/github\.com\/.+\/issues\/new$/));
    expect(region(words.credit).getByText(text.credit)).toBeInTheDocument();
    expect(region(words.more).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/mods/loan-shark", "/mods/mute-button"]);
    expect(screen.getByRole("main").textContent).not.toMatch(/[{}]/); // every blank was filled
  });

  it.each(["loan-shark", "mute-button"])("says %s is in testing and offers nothing to download or install", async (slug) => {
    open(`/mods/${slug}`);
    await settle();
    expect(screen.getByText("In testing")).toBeInTheDocument();
    expect(screen.getByText(words.testingNote)).toBeInTheDocument();
    expect(download()).toBeNull();
    expect(document.querySelector('a[href^="/downloads/"]')).toBeNull();
    expect(sections()).toEqual([
      ...Object.entries(words.parts).flatMap(([part, name]) => (texts[slug]!.parts[part as modsModule.ModPart] ? [name] : [])),
      words.credit, words.more,
    ]);
    expect(facts()).toEqual(Object.fromEntries(words.facts));
  });

  it("links the Steam Workshop once the mod is there, and warns against having it twice", async () => {
    pawnShop.workshop = "3400000001";
    loanShark.workshop = "3400000002";
    const { unmount } = open("/mods/pawn-shop");
    await settle();
    const steam = () => main().getByRole("link", { name: words.steam });
    expect(steam()).toHaveAttribute("href", "https://steamcommunity.com/sharedfiles/filedetails/?id=3400000001");
    expect(download()).not.toBeNull();
    expect(screen.getByText(words.steamNote)).toBeInTheDocument();
    unmount();

    // On Steam alone there is nothing to have twice.
    open("/mods/loan-shark");
    await settle();
    expect(steam()).toHaveAttribute("href", expect.stringMatching(/id=3400000002$/));
    expect(screen.queryByText(words.steamNote)).toBeNull();
  });

  it("shows at once the words the server sent with it, and never another mod's", async () => {
    let arrive!: () => void;
    const held = new Promise<ModTexts>((resolve) => (arrive = () => resolve(texts)));
    vi.spyOn(modsModule, "loadMods").mockReturnValue(held);
    window.history.replaceState(null, "", "/mods/pawn-shop");
    const el = document.createElement("script");
    el.type = "application/json";
    el.id = PAGE_MODS_ELEMENT_ID;
    el.setAttribute("data-path", "/mods/pawn-shop");
    el.textContent = JSON.stringify({ "pawn-shop": texts["pawn-shop"] });
    document.head.append(el);

    open("/mods/pawn-shop");
    expect(screen.getByText(texts["pawn-shop"]!.short)).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();

    fireEvent.click(region(words.more).getByRole("link", { name: "Loan Shark" }));
    expect(title()).toBe("Loan Shark");
    expect(screen.getByRole("status")).toHaveTextContent(words.loading);
    expect(screen.queryByText(texts["pawn-shop"]!.short)).toBeNull();
    await act(async () => (arrive(), void (await held)));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText(texts["loan-shark"]!.short)).toBeInTheDocument();
  });

  it("still offers the download when its words can't be fetched", async () => {
    vi.spyOn(modsModule, "loadMods").mockRejectedValue(new Error("offline"));
    open("/mods/pawn-shop");
    await settle();
    expect(screen.getByRole("status")).toHaveTextContent(words.failed);
    expect(download()).toHaveAttribute("href", "/downloads/pawn-shop.zip");
    expect(sections()).toEqual([words.install, words.bugs, words.more]);
  });

  it("is a not-found page for a name no mod has, with a way back to the list", () => {
    open("/mods/forger");
    expect(title()).toBe(pageContent.notFound.h1);
    expect(main().getByRole("link", { name: "Browse all mods" })).toHaveAttribute("href", "/mods");
  });
});
