import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import itemsJson from "@data/items.json";
import synergiesJson from "@data/synergies.json";
import { App } from "./App";

function open(path: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
}

const shelf = () => screen.getByRole("list", { name: "Your build" });
const picker = () => screen.getByRole("combobox", { name: "Add an item or trinket" });
const optionNames = () => screen.getAllByRole("option").map((o) => o.querySelector(".picker__name")?.textContent);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("builder", () => {
  it("starts empty with examples and says what the site does", () => {
    open("/");
    expect(screen.getByRole("heading", { level: 1, name: "Binding of Isaac synergy builder" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Start with what’s in your run" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What does isaac.toys do?" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Brimstone \+ Tammy's Head/ })).toHaveAttribute("href", "/?i=118.38");
    expect(document.title).toBe("Binding of Isaac Synergy Builder for Repentance | isaac.toys");
  });

  it("opens a build from a link and shows its synergy", () => {
    open("/?i=118.38");
    expect(screen.getByRole("heading", { level: 2, name: "1 synergy" })).toBeInTheDocument();
    expect(screen.getByText(/fires 10 Brimstone lasers in all directions/)).toBeInTheDocument();
    expect(within(shelf()).getByRole("link", { name: "Brimstone" })).toHaveAttribute("href", "/items/brimstone");
  });

  it("adds pickups from the search box with the keyboard alone", async () => {
    const user = open("/");
    await user.type(picker(), "brimst");
    expect(optionNames()[0]).toBe("Brimstone");
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(within(shelf()).getByRole("link", { name: "Brimstone" })).toBeInTheDocument();
    expect(picker()).toHaveValue("");
    expect(screen.getByRole("heading", { level: 2, name: "No known synergy yet" })).toBeInTheDocument();

    await user.type(picker(), "tammy");
    await user.keyboard("{ArrowDown}{ArrowUp}{Enter}");
    expect(screen.getByRole("heading", { level: 2, name: "1 synergy" })).toBeInTheDocument();
  });

  it("leaves out what is already in the build and says when nothing matches", async () => {
    const user = open("/?i=118");
    await user.type(picker(), "brimstone");
    expect(optionNames().length).toBeGreaterThan(0);
    expect(optionNames()).not.toContain("Brimstone");
    await user.clear(picker());
    await user.type(picker(), "zzzzzz");
    expect(screen.getByText(/Nothing called/)).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(picker()).toHaveValue("");
  });

  it("lists a room's items from the search box and links to all of them", async () => {
    const angel = itemsJson.filter((i) => i.pools?.includes("angel"));
    const user = open("/");
    await user.type(picker(), "angel room");
    const names = optionNames().filter(Boolean);
    expect(names).toHaveLength(8);
    for (const name of names) expect(angel.map((i) => i.name)).toContain(name);
    // Best first: the quality 4 ones lead.
    expect(angel.find((i) => i.name === names[0])?.quality).toBe(4);

    const seeAll = screen.getByRole("option", { name: `See all ${angel.length} on the Items page` });
    await user.keyboard("{ArrowUp}");
    expect(seeAll).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("searchbox", { name: "Search items" })).toHaveValue("angel room");
  });

  it("says nothing matches a room search with no hit, and opens the full list by mouse", async () => {
    const user = open("/");
    await user.type(picker(), "angel room zzzz");
    expect(screen.getByText("Nothing matches “angel room zzzz”.")).toBeInTheDocument();
    await user.clear(picker());
    await user.type(picker(), "shop");
    await user.click(screen.getByRole("option", { name: /^See all \d+ on the Items page$/ }));
    expect(screen.getByRole("searchbox", { name: "Search items" })).toHaveValue("shop");
  });

  it("adds a trinket and shows its stat change", async () => {
    const user = open("/?i=118");
    await user.type(picker(), "cancer");
    // "Cancer" is both an item and a trinket; pick the trinket.
    await user.click(screen.getAllByRole("option").find((o) => within(o).queryByText("Trinket"))!);
    expect(within(shelf()).getByRole("link", { name: /Cancer/ })).toHaveAttribute("href", "/trinkets/cancer");
    const summary = screen.getByRole("region", { name: "Build summary" });
    expect(within(summary).getByText("Leviathan")).toBeInTheDocument();
    expect(within(summary).getByText("1 of 3")).toBeInTheDocument();
  });

  it("offers pickups that complete a synergy and adds one", async () => {
    const user = open("/?i=118");
    const section = screen.getByRole("region", { name: "One pickup away" });
    const first = within(section).getAllByRole("listitem")[0]!;
    const add = within(first).getByRole("button", { name: /^Add .+ to the build$/ });
    const name = add.getAttribute("aria-label")!.replace(/^Add (.+) to the build$/, "$1");
    await user.click(add);
    expect(within(shelf()).getByRole("link", { name: new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /synerg/ })).not.toHaveTextContent("No known");

    await user.click(within(screen.getByRole("region", { name: "One pickup away" })).getByRole("button", { name: /Show all/ }));
    expect(screen.getByRole("button", { name: "Show fewer" })).toHaveAttribute("aria-expanded", "true");
  });

  it("removes a pickup and clears the build", async () => {
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("button", { name: "Remove Tammy's Head" }));
    expect(screen.getByRole("heading", { level: 2, name: "No known synergy yet" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByRole("heading", { name: "Start with what’s in your run" })).toBeInTheDocument();
  });

  it("asks for a character when synergies depend on one, and counts what the character starts with", async () => {
    const user = open("/?i=619");
    expect(screen.getByText(/more synergies depend on who you’re playing/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Choose character" }));
    const dialog = screen.getByRole("dialog", { name: "Who are you playing?" });
    await user.click(within(dialog).getByRole("button", { name: "Bethany" }));
    expect(screen.getByRole("heading", { level: 2, name: "2 synergies" })).toBeInTheDocument();
    expect(within(shelf()).getByText("Starts with")).toBeInTheDocument();

    await user.click(within(shelf()).getByRole("button", { name: /Bethany/ }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "No character" }));
    expect(within(shelf()).getByRole("button", { name: /Choose character/ })).toBeInTheDocument();
  });

  it("copies a link to the build", async () => {
    const user = open("/?c=azazel&i=118&t=39");
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await user.click(screen.getByRole("button", { name: "Copy link to this build" }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/?c=azazel&i=118&t=39`);
    expect(await screen.findByRole("button", { name: "Link copied" })).toBeInTheDocument();
  });

  it("remembers the build when you come back to the builder", async () => {
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("link", { name: "Items" }));
    expect(screen.getByRole("heading", { level: 1, name: "All Repentance items" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Builder" }));
    expect(within(shelf()).getByRole("link", { name: "Tammy's Head" })).toBeInTheDocument();
  });

  it("keeps the build when the Builder link is clicked on the builder itself", async () => {
    // Review finding: a link to "/" while the builder was already open read as "the build is now empty".
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("link", { name: "Builder" }));
    expect(within(shelf()).getByRole("link", { name: "Tammy's Head" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "1 synergy" })).toBeInTheDocument();

    // An edit made after coming back is the one that is kept.
    await user.click(screen.getByRole("button", { name: "Remove Tammy's Head" }));
    await user.click(screen.getByRole("link", { name: "Builder" }));
    expect(within(shelf()).getByRole("link", { name: "Brimstone" })).toBeInTheDocument();
    expect(within(shelf()).queryByRole("link", { name: "Tammy's Head" })).not.toBeInTheDocument();

    // Control: clearing is still clearing, and the same click does not bring the old build back.
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByRole("heading", { name: "Start with what’s in your run" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Builder" }));
    expect(screen.getByRole("heading", { name: "Start with what’s in your run" })).toBeInTheDocument();
    expect(within(shelf()).queryByRole("link", { name: "Brimstone" })).not.toBeInTheDocument();
  });

  it("goes home to an empty builder from the logo, on the builder and from any other page", async () => {
    // The owner, 2026-11-26: the logo goes to the home page, and it had kept the build on screen.
    const start = () => screen.queryByRole("heading", { name: "Start with what’s in your run" });
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("link", { name: "isaac.toys, home" }));
    expect(start()).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "1 synergy" })).not.toBeInTheDocument();
    // It stays empty: the Builder link does not bring the old build back.
    await user.click(screen.getByRole("link", { name: "Builder" }));
    expect(start()).toBeInTheDocument();

    // From another page too. Control first: the example opens a build, so the empty start is not a default.
    await user.click(screen.getByRole("link", { name: /Brimstone \+ Tammy's Head/ }));
    expect(screen.getByRole("heading", { level: 2, name: "1 synergy" })).toBeInTheDocument();
    expect(start()).not.toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Items" }));
    await user.click(screen.getByRole("link", { name: "isaac.toys, home" }));
    expect(start()).toBeInTheDocument();
  });

  it("switches between light and dark from the header, and says which way it goes", async () => {
    const user = open("/items");
    const header = within(document.querySelector<HTMLElement>(".site-header")!);
    expect(document.documentElement).not.toHaveAttribute("data-theme");
    await user.click(header.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    await user.click(header.getByRole("button", { name: "Switch to light theme" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(header.getByRole("button", { name: "Switch to dark theme" })).toBeInTheDocument();
  });

  it("lists the pages the header has no room for in the footer, each to its address", () => {
    open("/items");
    const more = within(within(screen.getByRole("contentinfo")).getByRole("navigation", { name: "More pages" }));
    expect(more.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Rooms", "/rooms"],
      ["Bosses", "/bosses"],
      ["Challenges", "/challenges"],
      ["Item pools", "/pools"],
      ["Transformations", "/transformations"],
      ["Cards and runes", "/cards"],
      ["Pills", "/pills"],
      ["Unlocks checklist", "/unlocks"],
      ["About, sources and credits", "/about"],
    ]);
  });

  it("credits CarbonDSP in the footer beside its brandmark, and keeps the unofficial notice", () => {
    open("/items");
    const footer = within(screen.getByRole("contentinfo"));
    // The brandmark is decorative: the credit beside it names CarbonDSP, so a screen reader hears it once.
    const mark = screen.getByRole("contentinfo").querySelector("img.site-footer__mark");
    expect(mark).toHaveAttribute("alt", "");
    // Under test Vite keeps the import's `?no-inline`; the build gives a hashed file name instead.
    expect(mark?.getAttribute("src")).toMatch(/carbondsp-reverse-128\.png(\?\S*)?$/);
    expect(mark?.getAttribute("srcset")).toMatch(/carbondsp-reverse-256\.png(\?\S*)? 2x$/);
    expect(footer.queryByRole("img")).toBeNull();
    const credit = footer.getByRole("link", { name: "CarbonDSP" });
    expect(credit).toHaveAttribute("href", "https://carbondsp.com/");
    expect(credit.closest("p")).toHaveTextContent(/^Built by CarbonDSP for the TBOI community\.$/);
    expect(footer.getByText(/isaac\.toys is an unofficial fan project, not affiliated with or endorsed by/)).toBeInTheDocument();
    expect(footer.getByRole("link", { name: "About, sources and credits" })).toHaveAttribute("href", "/about");
  });

  it("empties the build when its last pickup is removed, and keeps it empty", async () => {
    const user = open("/?i=118");
    await user.click(screen.getByRole("button", { name: "Remove Brimstone" }));
    expect(screen.getByRole("heading", { name: "Start with what’s in your run" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Items" }));
    await user.click(screen.getByRole("link", { name: "Builder" }));
    expect(screen.getByRole("heading", { name: "Start with what’s in your run" })).toBeInTheDocument();
  });
});

describe("which should I take", () => {
  const choicePicker = () => screen.getByRole("combobox", { name: "Add a pickup you could take" });
  const choices = () => screen.getByRole("list", { name: "Your choices" });
  const choice = (name: string) => within(choices()).getByRole("listitem", { name });
  const addChoice = async (user: ReturnType<typeof open>, text: string) => {
    await user.type(choicePicker(), text);
    await user.keyboard("{Enter}");
  };

  it("compares choices against the build, names the best fit, and takes one", async () => {
    const user = open("/?i=118");
    await addChoice(user, "tammy");
    await addChoice(user, "breakfast");
    const tammy = choice("Tammy's Head");
    expect(within(tammy).getByText("Best fit")).toBeInTheDocument();
    expect(within(tammy).getByText("S synergy with Brimstone")).toBeInTheDocument();
    const breakfast = choice("Breakfast");
    expect(within(breakfast).getByText("No known synergy with this build.")).toBeInTheDocument();
    expect(within(breakfast).getByText("Red hearts")).toBeInTheDocument();
    expect(within(breakfast).queryByText("Best fit")).toBeNull();

    // With one choice left there is nothing to compare it with.
    await user.click(within(breakfast).getByRole("button", { name: "Remove Breakfast from the choices" }));
    expect(within(choices()).queryByText("Best fit")).toBeNull();

    // Taking one clears the others too.
    await addChoice(user, "breakfast");
    await user.click(within(tammy).getByRole("button", { name: "Take Tammy's Head" }));
    expect(within(shelf()).getByRole("link", { name: "Tammy's Head" })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Your choices" })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "1 synergy" })).toBeInTheDocument();
  });

  it("shows the transformation a choice completes, its devil price, and its synergy for the character", async () => {
    const user = open("/?c=blue-baby&i=145.212");
    await addChoice(user, "guppy's paw");
    const paw = choice("Guppy's Paw");
    expect(within(paw).getByText("Guppy")).toBeInTheDocument();
    expect(within(paw).getByText("3 of 3, transformed")).toBeInTheDocument();
    expect(within(paw).getByText("Devil deal price: 1 heart container")).toBeInTheDocument();
    expect(within(paw).getByText("for this character")).toBeInTheDocument();
  });

  it("compares a trinket, whose synergy needs nothing else", async () => {
    const user = open("/?i=118");
    await user.type(choicePicker(), "cancer");
    await user.click(screen.getAllByRole("option").find((o) => within(o).queryByText("Trinket"))!);
    const cancer = choice("Cancer");
    expect(within(cancer).getByText("Trinket")).toBeInTheDocument();
    expect(within(cancer).getByText("on its own")).toBeInTheDocument();
    expect(within(cancer).getByRole("link", { name: "Cancer" })).toHaveAttribute("href", "/trinkets/cancer");
  });

  it("leaves out what is in the build or already a choice, and takes four at most", async () => {
    const user = open("/?i=118");
    await user.type(choicePicker(), "brimstone");
    expect(optionNames()).not.toContain("Brimstone");
    await user.clear(choicePicker());
    await addChoice(user, "tammy");
    await user.type(choicePicker(), "tammy");
    expect(optionNames()).not.toContain("Tammy's Head");
    await user.clear(choicePicker());
    for (const name of ["breakfast", "sad onion", "lunch"]) await addChoice(user, name);
    expect(within(choices()).getAllByRole("listitem", { name: /./ }).filter((li) => li.parentElement === choices())).toHaveLength(4);
    expect(choicePicker()).toHaveAttribute("placeholder", "Remove a choice to add one");
    await user.type(choicePicker(), "dinner");
    expect(optionNames()[0]).toBe("Dinner");
    await user.keyboard("{Enter}");
    expect(within(choices()).queryByRole("listitem", { name: "Dinner" })).toBeNull();
  });

  it("compares the first pickups of a run on an empty builder, and keeps choices when the last pickup goes", async () => {
    const user = open("/");
    expect(screen.getByRole("heading", { name: "Start with what’s in your run" })).toBeInTheDocument();
    await addChoice(user, "tammy");
    await addChoice(user, "breakfast");
    expect(within(choice("Tammy's Head")).getByText("No known synergy with this build.")).toBeInTheDocument();
    expect(within(choices()).queryByText("Best fit")).toBeNull();
    await user.click(within(choice("Breakfast")).getByRole("button", { name: "Take Breakfast" }));
    expect(within(shelf()).getByRole("link", { name: "Breakfast" })).toBeInTheDocument();

    await addChoice(user, "tammy");
    await user.click(screen.getByRole("button", { name: "Remove Breakfast" }));
    expect(screen.getByRole("heading", { name: "Start with what’s in your run" })).toBeInTheDocument();
    expect(choice("Tammy's Head")).toBeInTheDocument();
  });

  it("lists three gains and counts the rest, under the pickup's own effect line", async () => {
    // 20/20, A Lump of Coal, 4.5 Volt and Almond Milk each have a synergy with Brimstone.
    const user = open("/?i=245.132.647.561");
    await addChoice(user, "brimstone");
    const brimstone = choice("Brimstone");
    expect(within(brimstone).getByText("Tears become blood laser, hits 9 times")).toBeInTheDocument();
    const gains = within(brimstone).getByRole("list", { name: "Synergies Brimstone adds" });
    const rows = within(gains).getAllByRole("listitem");
    const more = rows.at(-1)!;
    expect(more).toHaveTextContent(/^and \d+ more$/);
    expect(rows).toHaveLength(4);
  });

  it("can't take an item into a full build, but a trinket still fits", async () => {
    const user = open(`/?i=${Array.from({ length: 16 }, (_, n) => n + 1).join(".")}`);
    await addChoice(user, "tammy");
    await user.type(choicePicker(), "cancer");
    await user.click(screen.getAllByRole("option").find((o) => within(o).queryByText("Trinket"))!);
    const tammy = choice("Tammy's Head");
    expect(within(tammy).getByRole("button", { name: "Take Tammy's Head" })).toBeDisabled();
    expect(within(tammy).getByText("Your build is full")).toBeInTheDocument();
    const cancer = choice("Cancer");
    expect(within(cancer).getByRole("button", { name: "Take Cancer" })).toBeEnabled();
    expect(within(cancer).queryByText("Your build is full")).toBeNull();
  });

  it("brings the choices back after a reload of the tab", () => {
    sessionStorage.setItem("isaac-toys:choices:v1", JSON.stringify([{ kind: "item", id: 38 }]));
    open("/?i=118");
    expect(within(choice("Tammy's Head")).getByText("with Brimstone")).toBeInTheDocument();
  });

  it("keeps the choices while you read an item's page, drops one that joins the build, and Clear all clears them", async () => {
    const user = open("/?i=118");
    await addChoice(user, "tammy");
    await addChoice(user, "breakfast");
    await user.click(within(choice("Tammy's Head")).getByRole("link", { name: "Tammy's Head" }));
    expect(screen.getByRole("heading", { level: 1, name: /Tammy's Head/ })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Builder" }));
    expect(choice("Tammy's Head")).toBeInTheDocument();

    await user.type(picker(), "breakfast");
    await user.keyboard("{Enter}");
    expect(within(choices()).queryByRole("listitem", { name: "Breakfast" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Clear all" }));
    await user.type(picker(), "brimstone");
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("list", { name: "Your choices" })).toBeNull();
  });
});

describe("AI analysis", () => {
  const answer = (body: unknown, status = 200) =>
    vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
  const READ = {
    howItPlays: ["Ten lasers at once with Brimstone."],
    bestInteractions: ["Tammy's Head fires every laser you have."],
    watchOutFor: [],
    verdict: { tier: "S", why: "It clears rooms." },
  };
  const reply = (extra: Record<string, unknown> = {}) => ({ read: READ, found: [], cached: false, remaining: 4, limit: 5, ...extra });
  const line = (text: string) => (_: string, el: Element | null) => el?.tagName === "LI" && el.textContent === text;

  it("sends only ids and lays the read out in sections", async () => {
    const fetchMock = answer(reply());
    vi.stubGlobal("fetch", fetchMock);
    const user = open("/?c=azazel&i=118.38");
    await user.click(screen.getByRole("button", { name: "Analyse this build" }));

    const plays = await screen.findByText(line("Ten lasers at once with Brimstone."));
    // The pickup it names is shown with its sprite.
    expect(within(plays).getByText("Brimstone").closest(".ai-mention")?.querySelector(".sprite")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "Verdict: S tier, run-defining" })).toBeInTheDocument();
    expect(screen.getByText("It clears rooms.")).toBeInTheDocument();
    const sections = ["How it plays", "Best interactions"].map((name) => screen.getByRole("region", { name }));
    expect(sections.map((s) => s.dataset.tone)).toEqual(["light", "deep"]);
    // A section with nothing in it is left out.
    expect(screen.queryByRole("heading", { name: "Watch out for" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /New synergy found/ })).not.toBeInTheDocument();
    expect(screen.getByText(/4 of 5 analyses left today/)).toBeInTheDocument();

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/analyze");
    expect(JSON.parse(init.body)).toEqual({ character: "azazel", items: [118, 38], trinkets: [] });
  });

  it("says when a saved answer was reused", async () => {
    vi.stubGlobal("fetch", answer(reply({ cached: true, remaining: 5 })));
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("button", { name: "Analyse this build" }));
    expect(await screen.findByText(/analysed before/)).toBeInTheDocument();
  });

  it("treats an answer in a shape it can't show as no answer", async () => {
    vi.stubGlobal("fetch", answer({ text: "How it plays:\n- The old plain text.", cached: false, remaining: 4, limit: 5 }));
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("button", { name: "Analyse this build" }));
    expect(await screen.findByText(/didn't answer/)).toBeInTheDocument();
    expect(screen.queryByText(/The old plain text/)).not.toBeInTheDocument();
  });

  it("shows the server's reason when the daily limit is reached, with no retry", async () => {
    vi.stubGlobal("fetch", answer({ detail: { code: "rate_limited", message: "Come back tomorrow." } }, 429));
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("button", { name: "Analyse this build" }));
    expect(await screen.findByText("Come back tomorrow.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
  });

  it("offers a retry when the request itself fails, and explains an unconfigured site", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network down")));
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("button", { name: "Analyse this build" }));
    expect(await screen.findByText(/didn't answer/)).toBeInTheDocument();

    vi.stubGlobal("fetch", answer({ detail: {} }, 503));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(/isn't switched on/)).toBeInTheDocument();
  });

  it("drops the answer when the build changes", async () => {
    vi.stubGlobal("fetch", answer(reply()));
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("button", { name: "Analyse this build" }));
    expect(await screen.findByText("It clears rooms.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove Tammy's Head" }));
    expect(screen.queryByText("It clears rooms.")).not.toBeInTheDocument();
  });

  describe("synergies found", () => {
    const FIND = {
      key: "i:1.2|t:|c:",
      itemIds: [1, 2],
      trinketIds: [],
      characterSlugs: [],
      rating: "B",
      description: "Three fast tears a shot.",
    };

    it("shows a find as a New synergy found card at the bottom, saves it, and sends it for review", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify(reply({ found: [FIND] }))))
        .mockResolvedValueOnce(new Response(JSON.stringify({ received: true, ids: [7] })));
      vi.stubGlobal("fetch", fetchMock);
      const user = open("/?i=1.2");
      await user.click(screen.getByRole("button", { name: "Analyse this build" }));

      const card = await screen.findByRole("region", { name: /New synergy found/ });
      expect(within(card).getByRole("heading", { level: 3, name: "New synergy found" })).toBeInTheDocument();
      expect(within(card).getByText("Three fast tears a shot.")).toBeInTheDocument();
      expect(within(card).getByText("The Sad Onion")).toBeInTheDocument();
      // At the very bottom: after every section of the read.
      const sections = screen.getAllByRole("region").filter((r) => r.classList.contains("ai-read__section"));
      for (const section of sections) {
        expect(section.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }

      await user.click(within(card).getByRole("button", { name: "Save to my synergies" }));
      expect(within(card).getByText("Saved to your synergies")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 2, name: "1 synergy" })).toBeInTheDocument();
      const [saved] = JSON.parse(localStorage.getItem("isaac-toys:my-synergies:v1")!);
      expect(saved).toMatchObject({ itemIds: [1, 2], rating: "B", description: "Three fast tears a shot.", custom: true });

      await user.click(within(card).getByRole("button", { name: "Send for review" }));
      expect(await within(card).findByText(/Sent for review/)).toBeInTheDocument();
      expect(within(card).queryByRole("button", { name: "Send for review" })).not.toBeInTheDocument();
      const [url, init] = fetchMock.mock.calls[1]!;
      expect(url).toBe("/api/submissions/from-analysis");
      // The find's key, never the words: the server stores its own copy.
      expect(JSON.parse(init.body)).toEqual({ character: null, items: [1, 2], trinkets: [], picks: ["i:1.2|t:|c:"] });
    });

    it("gives each find its own send button, and says why one failed on that card", async () => {
      const second = { ...FIND, key: "i:1|t:|c:azazel", itemIds: [1], characterSlugs: ["azazel"], description: "Only as Azazel." };
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify(reply({ found: [FIND, second] }))))
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ detail: { code: "submissions_limited", message: "More tomorrow." } }), { status: 429 }),
        );
      vi.stubGlobal("fetch", fetchMock);
      const user = open("/?c=azazel&i=1.2");
      await user.click(screen.getByRole("button", { name: "Analyse this build" }));
      const cards = await screen.findAllByRole("region", { name: /New synergy found/ });
      expect(cards).toHaveLength(2);
      expect(within(cards[1]!).getByText("Azazel")).toBeInTheDocument();

      await user.click(within(cards[1]!).getByRole("button", { name: "Send for review" }));
      expect(await within(cards[1]!).findByText("More tomorrow.")).toBeInTheDocument();
      expect(JSON.parse(fetchMock.mock.calls[1]![1].body).picks).toEqual(["i:1|t:|c:azazel"]);
      // The failure stays on its card; the other is untouched and can still be sent.
      expect(within(cards[1]!).getByRole("button", { name: "Send for review" })).toBeInTheDocument();
      expect(within(cards[0]!).queryByText("More tomorrow.")).not.toBeInTheDocument();
      expect(within(cards[0]!).getByRole("button", { name: "Send for review" })).toBeInTheDocument();
    });
  });
});

describe("your own synergies", () => {
  it("saves one for the build on screen, shows it, and deletes it", async () => {
    const user = open("/?c=azazel&i=118.38");
    await user.click(screen.getByRole("button", { name: "Add your own synergy" }));
    const dialog = screen.getByRole("dialog", { name: "Add your own synergy" });

    await user.click(within(dialog).getByRole("button", { name: "Save synergy" }));
    expect(within(dialog).getByText(/Say what the combination does/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("checkbox", { name: "Only when playing Azazel" }));
    await user.click(within(dialog).getByRole("radio", { name: "B" }));
    await user.type(within(dialog).getByRole("textbox", { name: "What happens?" }), "My own note about this pair.");
    await user.click(within(dialog).getByRole("button", { name: "Save synergy" }));

    expect(screen.getByText("My own note about this pair.")).toBeInTheDocument();
    expect(screen.getByText("Yours")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("isaac-toys:my-synergies:v1")!)).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.queryByText("My own note about this pair.")).not.toBeInTheDocument();
  });

  it("can be cancelled without saving", async () => {
    const user = open("/?i=118.38");
    await user.click(screen.getByRole("button", { name: "Add your own synergy" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    expect(localStorage.getItem("isaac-toys:my-synergies:v1")).toBeNull();
  });
});

describe("sending your synergy to the site", () => {
  const ok = () => new Response(JSON.stringify({ received: true, id: 3, duplicate: false }));

  it("saves it here and sends it, with an optional link", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetchMock);
    const user = open("/?i=1.2");
    await user.click(screen.getByRole("button", { name: "Add your own synergy" }));
    const dialog = screen.getByRole("dialog", { name: "Add your own synergy" });
    await user.type(within(dialog).getByRole("textbox", { name: "What happens?" }), "Three fast tears.");
    await user.click(within(dialog).getByRole("checkbox", { name: "Send it to isaac.toys for the shared list" }));
    await user.type(within(dialog).getByRole("textbox", { name: /Where did you see it/ }), "https://example.com/wiki");
    await user.click(within(dialog).getByRole("button", { name: "Save and send" }));

    expect(await within(dialog).findByText(/Saved to your synergies, and sent to isaac.toys/)).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/submissions");
    expect(JSON.parse(init.body)).toEqual({
      character: null,
      items: [1, 2],
      trinkets: [],
      rating: "A",
      description: "Three fast tears.",
      sourceUrl: "https://example.com/wiki",
      website: "",
    });
    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(screen.getByText("Sent for review")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send to isaac.toys" })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("isaac-toys:my-synergies:v1")!)[0].submitted).toBe(true);
  });

  it("needs two things to send, and says so", async () => {
    const user = open("/?i=1");
    await user.click(screen.getByRole("button", { name: "Add your own synergy" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("checkbox", { name: "Send it to isaac.toys for the shared list" })).toBeDisabled();
    expect(within(dialog).getByText(/needs two things/)).toBeInTheDocument();
  });

  it("keeps the words when sending fails, and can save them without sending", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: { code: "invalid", message: "Bad link." } }), { status: 422 })),
    );
    const user = open("/?i=1.2");
    await user.click(screen.getByRole("button", { name: "Add your own synergy" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByRole("textbox", { name: "What happens?" }), "Words to keep.");
    await user.click(within(dialog).getByRole("checkbox", { name: "Send it to isaac.toys for the shared list" }));
    await user.click(within(dialog).getByRole("button", { name: "Save and send" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Bad link.");
    expect(localStorage.getItem("isaac-toys:my-synergies:v1")).toBeNull();

    // Emptied after the failure, the fallback refuses too (CodeRabbit, PR #12).
    const words = within(dialog).getByRole("textbox", { name: "What happens?" });
    await user.clear(words);
    await user.click(within(dialog).getByRole("button", { name: "Save without sending" }));
    expect(within(dialog).getByText(/Say what the combination does/)).toBeInTheDocument();
    expect(localStorage.getItem("isaac-toys:my-synergies:v1")).toBeNull();
    await user.type(words, "Words to keep.");

    await user.click(within(dialog).getByRole("button", { name: "Save without sending" }));
    expect(screen.getByText("Words to keep.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send to isaac.toys" })).toBeInTheDocument();
  });

  it("sends one saved earlier from its card", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetchMock);
    const user = open("/?c=azazel&i=118");
    await user.click(screen.getByRole("button", { name: "Add your own synergy" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("checkbox", { name: "Only when playing Azazel" }));
    await user.type(within(dialog).getByRole("textbox", { name: "What happens?" }), "A pickup and a character.");
    await user.click(within(dialog).getByRole("button", { name: "Save synergy" }));
    expect(fetchMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Send to isaac.toys" }));
    expect(await screen.findByText("Sent for review")).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toMatchObject({ character: "azazel", items: [118] });
  });

  it("says why a card couldn't be sent", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    const user = open("/?i=1.2");
    await user.click(screen.getByRole("button", { name: "Add your own synergy" }));
    await user.type(within(screen.getByRole("dialog")).getByRole("textbox", { name: "What happens?" }), "Offline one.");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save synergy" }));
    await user.click(screen.getByRole("button", { name: "Send to isaac.toys" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("It couldn't be sent. Try again in a moment.");
  });
});

describe("browse and detail pages", () => {
  it("filters items by name, quality and type", async () => {
    const user = open("/items");
    expect(screen.getByRole("status")).toHaveTextContent("719 items");
    await user.type(screen.getByRole("searchbox", { name: "Search items" }), "brim");
    expect(screen.getByRole("status")).toHaveTextContent(/^\d+ of 719 items$/);
    expect(screen.getByRole("link", { name: /^Brimstone\s*Quality 4 of 4$/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(screen.queryByRole("link", { name: /^Brimstone\s*Quality 4 of 4$/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Active" }));
    await user.click(screen.getByRole("button", { name: "Quality 0" }));
    expect(screen.getByText(/No item matches those filters/)).toBeInTheDocument();
  });

  it("finds items by room from the box or a hint, and by a word of the effect", async () => {
    const inPool = (pool: string) => itemsJson.filter((i) => i.pools?.includes(pool)).length;
    const box = () => screen.getByRole("searchbox", { name: "Search items" });
    const brimstone = { name: /^Brimstone\s*Quality 4 of 4$/ };
    const user = open("/items");
    await user.type(box(), "angel room");
    expect(screen.getByRole("status")).toHaveTextContent(`${inPool("angel")} of 719 items · found in Angel Room`);
    expect(screen.getByRole("link", { name: /^Guardian Angel/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", brimstone)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "devil deal" }));
    expect(box()).toHaveValue("devil deal");
    expect(screen.getByRole("status")).toHaveTextContent(`${inPool("devil")} of 719 items · found in Devil Room`);
    expect(screen.getByRole("link", brimstone)).toBeInTheDocument();

    await user.clear(box());
    await user.type(box(), "homing tears");
    expect(screen.getByRole("link", { name: /^Spoon Bender/ })).toBeInTheDocument();
  });

  it("opens the item list already searched from an address", () => {
    open("/items?q=secret+room+quality+4");
    expect(screen.getByRole("searchbox", { name: "Search items" })).toHaveValue("secret room quality 4");
    const count = itemsJson.filter((i) => i.pools?.includes("secret") && i.quality === 4).length;
    expect(screen.getByRole("status")).toHaveTextContent(`${count} of 719 items · found in Secret Room · Quality 4`);
  });

  it("clears the search when the Items link opens the bare list", async () => {
    const user = open("/items?q=devil+room");
    expect(screen.getByRole("status")).toHaveTextContent(/^\d+ of 719 items · found in Devil Room$/);
    await user.click(screen.getByRole("link", { name: "Items" }));
    expect(screen.getByRole("searchbox", { name: "Search items" })).toHaveValue("");
    expect(screen.getByRole("status")).toHaveTextContent(/^719 items$/);
  });

  it("shows an item with its facts and adds it to the build", async () => {
    const user = open("/items/brimstone");
    expect(screen.getByRole("heading", { level: 1, name: "Brimstone" })).toBeInTheDocument();
    expect(screen.getByText("Tears become blood laser, hits 9 times")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Devil Room" })).toHaveAttribute("href", "/pools/devil-room");
    expect(screen.getByRole("link", { name: "Ultra Secret Room" })).toHaveAttribute("href", "/pools/ultra-secret-room");
    // Read from the data: a weekly fold can add one (run 46327073935 added Brimstone + Twisted Pair).
    const withBrimstone = synergiesJson.filter((s) => (s.items as string[]).includes("Brimstone")).length;
    expect(withBrimstone).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { level: 2, name: `${withBrimstone} synergies with Brimstone` }),
    ).toBeInTheDocument();
    expect(screen.getByText(/The strongest are with Azazel, Crown of Light and Epic Fetus/)).toBeInTheDocument();
    expect(document.title).toBe("Brimstone Synergies in The Binding of Isaac | isaac.toys");

    await user.click(screen.getByRole("button", { name: "Add to my build" }));
    expect(within(shelf()).getByRole("link", { name: "Brimstone" })).toBeInTheDocument();
  });

  it("shows what the game's files say: charge, devil price, pickups, familiar, unlock", () => {
    const fact = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling?.textContent;
    open("/items/the-d6");
    expect(fact("Charge")).toBe("6 charges");
    expect(fact("Unlock")).toBe("Kill Isaac with Blue Baby (achievement 29)");
  });

  it("shows a devil price, a familiar's tag and a trinket's unlock", () => {
    const fact = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling?.textContent;
    const { unmount } = render(
      <MemoryRouter initialEntries={["/items/brother-bobby"]}>
        <App />
      </MemoryRouter>,
    );
    expect(fact("Devil deal price")).toBe("1 heart container");
    expect(screen.getByText("Familiar", { selector: ".tag" })).toBeInTheDocument();
    unmount();

    open("/trinkets/swallowed-penny");
    expect(fact("Unlock")).toBe("Beat Challenge #15 (achievement 101)");
    expect(screen.queryByText("Charge", { selector: "dt" })).not.toBeInTheDocument();
  });

  it("is honest about an item with nothing written for it", () => {
    // Picked, not named: a named item stops being empty the day a fold gives it a synergy (2026-12-22).
    const written = new Set(synergiesJson.flatMap((s) => s.items));
    open(`/items/${itemsJson.find((i) => !written.has(i.name))!.slug}`);
    expect(screen.getByRole("heading", { level: 2, name: "No synergies written down yet" })).toBeInTheDocument();
    expect(screen.getByText(/That is a gap in the list/)).toBeInTheDocument();
  });

  it("says when an item only changes stats", () => {
    open("/items/the-sad-onion");
    expect(screen.getByText("A stat item that only changes your numbers.")).toBeInTheDocument();
  });

  it("says a room only narrows items when it is searched on the Trinkets page", async () => {
    const user = open("/trinkets");
    await user.type(screen.getByRole("searchbox", { name: "Search trinkets" }), "angel room");
    expect(screen.getByText(/Trinkets have no room pool/)).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "See items found in Angel Room" }));
    expect(screen.getByRole("searchbox", { name: "Search items" })).toHaveValue("angel room");
  });

  it("shows a trinket and a character, and builds as that character", async () => {
    const user = open("/trinkets");
    await user.type(screen.getByRole("searchbox", { name: "Search trinkets" }), "cancer");
    await user.click(screen.getByRole("link", { name: "Cancer" }));
    expect(screen.getByRole("heading", { level: 1, name: "Cancer" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add to my build" }));
    expect(within(shelf()).getByRole("link", { name: /Cancer/ })).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Characters" }));
    await user.click(screen.getByRole("link", { name: "Lilith" }));
    expect(screen.getAllByRole("link", { name: "Box of Friends" })[0]).toHaveAttribute("href", "/items/box-of-friends");
    await user.click(screen.getByRole("button", { name: /Build as Lilith/ }));
    expect(within(shelf()).getByRole("button", { name: /Lilith/ })).toBeInTheDocument();
  });

  it("searches and filters the full synergy list and pages through it", async () => {
    const user = open("/synergies");
    expect(screen.getByRole("status")).toHaveTextContent(`${synergiesJson.length} synergies`);
    expect(screen.getAllByRole("article")).toHaveLength(40);
    await user.click(screen.getByRole("button", { name: "Show 40 more" }));
    expect(screen.getAllByRole("article")).toHaveLength(80);

    await user.type(screen.getByRole("searchbox", { name: "Search synergies" }), "tammy brimstone");
    expect(screen.getByRole("status")).toHaveTextContent(`of ${synergiesJson.length} synergies`);
    expect(screen.getByRole("link", { name: "Open in builder" })).toHaveAttribute("href", "/?i=118.38");
    await user.click(screen.getByRole("button", { name: "D tier" }));
    expect(screen.getByText(/Nothing in the list matches/)).toBeInTheDocument();
  });

  it("renders the About page from the shared text", () => {
    open("/about");
    expect(screen.getByRole("heading", { level: 1, name: "About isaac.toys" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "How do the synergy ratings work?" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Rebirth Item Tracker" })).toHaveAttribute(
      "href",
      "https://github.com/Rchardon/RebirthItemTracker",
    );
    expect(screen.getByText(/last updated on \d+ \w+ \d{4}/)).toBeInTheDocument();
  });

  it("treats an address in the wrong case as not found, as the server does", () => {
    // Review finding: the router matched /Items while the server (and the page title) said 404.
    open("/Items");
    expect(screen.getByRole("heading", { level: 1, name: "This room is empty" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Brimstone/ })).not.toBeInTheDocument();
  });

  it("shows a not-found page for an address that leads nowhere", () => {
    open("/items/not-a-real-item");
    expect(screen.getByRole("heading", { level: 1, name: "This room is empty" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse all items" })).toHaveAttribute("href", "/items");
  });
});

describe("item pool and transformation pages", () => {
  const inPool = (pool: string) => itemsJson.filter((i) => i.pools?.includes(pool));
  const tiles = (name: string) => within(screen.getByRole("list", { name })).getAllByRole("link");

  it("lists every pool with how many items it holds", () => {
    open("/pools");
    expect(screen.getByRole("heading", { level: 1, name: "Item pools" })).toBeInTheDocument();
    expect(tiles("Item pools")).toHaveLength(24);
    expect(screen.getByRole("link", { name: new RegExp(`^Devil Room\\s*${inPool("devil").length} items$`) })).toHaveAttribute(
      "href",
      "/pools/devil-room",
    );
    expect(document.title).toBe("All 24 Binding of Isaac Item Pools | isaac.toys");
  });

  it("shows a pool's items best first and what Repentance+ changes in it", () => {
    open("/pools/devil-room");
    expect(screen.getByRole("heading", { level: 1, name: "Devil Room items" })).toBeInTheDocument();
    const devil = tiles("Devil Room items");
    expect(devil).toHaveLength(inPool("devil").length);
    expect(devil[0]).toHaveAttribute("href", "/items/abyss");
    expect(within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByRole("link")).toHaveAttribute(
      "href",
      "/pools",
    );
    expect(tiles("Also in this pool in Repentance+").map((a) => a.getAttribute("href"))).toEqual(["/items/dry-baby"]);
    expect(tiles("Not in this pool in Repentance+").map((a) => a.getAttribute("href"))).toEqual([
      "/items/brother-bobby",
      "/items/sister-maggy",
    ]);
  });

  it("leaves out the Repentance+ sections where nothing changes", () => {
    open("/pools/angel-room");
    expect(screen.queryByRole("heading", { name: /Repentance\+/ })).not.toBeInTheDocument();
  });

  it("lists every transformation with what it needs", () => {
    open("/transformations");
    expect(tiles("Transformations")).toHaveLength(15);
    expect(screen.getByRole("link", { name: /^Guppy\s*Any 3 of 8$/ })).toHaveAttribute("href", "/transformations/guppy");
    expect(screen.getByRole("link", { name: /^Necromancer\s*Any 3 of 3\s*Repentance\+ only$/ })).toBeInTheDocument();
  });

  it("shows what counts toward a transformation, trinkets and Repentance+ marks included", () => {
    open("/transformations/guppy");
    expect(screen.getByRole("heading", { level: 1, name: "Guppy" })).toBeInTheDocument();
    expect(screen.getByText("To transform, pick up any 3 of these 8 items and trinkets.")).toBeInTheDocument();
    const members = tiles("Guppy");
    expect(members).toHaveLength(8);
    expect(members.at(-1)).toHaveAttribute("href", "/trinkets/kids-drawing");
    expect(members.at(-1)).toHaveTextContent("Trinket");
    expect(screen.getByRole("link", { name: /revision 262417/ })).toHaveAttribute(
      "href",
      "https://bindingofisaacrebirth.wiki.gg/wiki/Guppy",
    );
  });

  it("says when only Repentance+ counts a transformation", () => {
    open("/transformations/necromancer");
    expect(screen.getByText("Repentance+ only. To transform, pick up any 3 of these 3 items and trinkets.")).toBeInTheDocument();
    for (const tile of tiles("Necromancer")) expect(tile).toHaveTextContent("Repentance+ only");
  });

  it("never asks for more of a list than it holds: Stompy's pills make up the rest", () => {
    open("/transformations/stompy");
    expect(screen.getByText("To transform, pick up 3 in all: these 2 count, and so do the pickups noted below.")).toBeInTheDocument();
    expect(screen.getByText("One Makes You Larger pills count too.")).toBeInTheDocument();
  });

  it("badges Stompy by what it needs in all", () => {
    open("/transformations");
    expect(screen.getByRole("link", { name: /^Stompy\s*3 in all, from 2 and more$/ })).toBeInTheDocument();
  });

  it("links what a pickup counts toward to its transformation", () => {
    open("/items/seraphim");
    const row = screen.getByText("Counts toward", { selector: "dt" }).nextElementSibling!;
    expect(row.textContent).toBe("Conjoined, Seraphim (Repentance+ only)");
    expect(within(row as HTMLElement).getByRole("link", { name: "Seraphim (Repentance+ only)" })).toHaveAttribute(
      "href",
      "/transformations/seraphim",
    );
  });

  it.each(["/pools/devil", "/pools/nowhere", "/transformations/nope", "/transformations/Guppy"])(
    "answers %s with the not-found page",
    (path) => {
      open(path);
      expect(screen.getByRole("heading", { level: 1, name: "This room is empty" })).toBeInTheDocument();
    },
  );

  it("links both lists from the footer", () => {
    open("/");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: "Item pools" })).toHaveAttribute("href", "/pools");
    expect(within(footer).getByRole("link", { name: "Transformations" })).toHaveAttribute("href", "/transformations");
  });
});
