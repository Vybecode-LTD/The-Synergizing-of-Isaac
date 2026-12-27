import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { gameData } from "../engine/data";
import { suggestAdditions } from "../engine/synergy";
import { UNLOCKS_KEY } from "../hooks/useUnlocks";

// dev plans/contracts/unlock-checklist.md, section 7
function open(path: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
}

const TOTAL = gameData.achievements.length;
const stored = () => JSON.parse(localStorage.getItem(UNLOCKS_KEY) ?? "null") as unknown;
const store = (ids: number[]) => localStorage.setItem(UNLOCKS_KEY, JSON.stringify(ids));
const progress = () => screen.getByText(/ of \d+ ticked$/, { selector: ".unlocks__progress" });
/** A group's own count, beside its heading. */
const groupCount = (name: string) => {
  const heading = screen.getByRole("heading", { level: 2, name });
  return within(heading.closest("section")!).getByText(/^\d+ of \d+ ticked$/);
};
const row = (id: number) => document.getElementById(`achievement-${id}`)!;

afterEach(() => vi.restoreAllMocks());

describe("the unlocks page", () => {
  it("lists every achievement in its group, with a tick box each and nothing ticked", () => {
    open("/unlocks");
    expect(screen.getByRole("heading", { level: 1, name: "Unlocks checklist" })).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(TOTAL);
    expect(progress()).toHaveTextContent(`0 of ${TOTAL} ticked`);
    for (const name of ["Characters", "Items", "Trinkets", "Everything else"]) {
      expect(groupCount(name)).toHaveTextContent(/^0 of \d+ ticked$/);
    }
    // A row says how to earn it, from the game's files or else the wiki, and links what it unlocks.
    const cube = row(6);
    expect(within(cube).getByRole("checkbox", { name: "A Cube of Meat #6" })).not.toBeChecked();
    expect(within(cube).getByText("Beat Mom for the 1st time")).toBeInTheDocument();
    expect(within(cube).getByRole("link", { name: "Cube of Meat" })).toHaveAttribute("href", "/items/cube-of-meat");
    expect(within(row(95)).getByText("Beat Challenge #20 (Purist)")).toBeInTheDocument();
    expect(screen.queryByText("The game’s files don’t say how to earn it")).not.toBeInTheDocument();
    expect(within(row(638)).getByText("Repentance+ only")).toBeInTheDocument();
    // Nothing is suggested until the visitor has said what they have.
    expect(screen.queryByRole("region", { name: "Worth unlocking next" })).not.toBeInTheDocument();
  });

  it("ticks one, saves it, counts it, and then suggests what is worth unlocking", async () => {
    const user = open("/unlocks");
    await user.click(screen.getByRole("checkbox", { name: "A Cube of Meat #6" }));
    expect(stored()).toEqual([6]);
    expect(progress()).toHaveTextContent(`1 of ${TOTAL} ticked`);
    expect(groupCount("Items")).toHaveTextContent(/^1 of \d+ ticked$/);
    const worth = screen.getByRole("region", { name: "Worth unlocking next" });
    const entries = within(worth).getAllByRole("listitem");
    expect(entries).toHaveLength(10);
    // Each names a pickup, its synergy count and the way to its row.
    expect(within(entries[0]!).getByText(/^\d+ synerg(y|ies)$/)).toBeInTheDocument();
    expect(within(entries[0]!).getAllByRole("link")[1]!.getAttribute("href")).toMatch(/#achievement-\d+$/);
  });

  it("filters to what is still locked or already unlocked", async () => {
    store([6]);
    const user = open("/unlocks");
    await user.click(screen.getByRole("button", { name: "Still locked" }));
    expect(screen.getByRole("button", { name: "Still locked" })).toHaveAttribute("aria-pressed", "true");
    expect(document.getElementById("achievement-6")).toBeNull();
    expect(screen.getAllByRole("checkbox")).toHaveLength(TOTAL - 1);
    await user.click(screen.getByRole("button", { name: "Unlocked" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(screen.getByRole("checkbox", { name: "A Cube of Meat #6" })).toBeChecked();
    // A group with nothing to show says so.
    expect(screen.getAllByText("Nothing to show here.")).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(TOTAL);
  });

  it("ticks all at once, and asks before unticking all", async () => {
    const user = open("/unlocks");
    expect(screen.getByRole("button", { name: "Untick all" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Tick all" }));
    expect(progress()).toHaveTextContent(`${TOTAL} of ${TOTAL} ticked`);
    expect((stored() as number[]).length).toBe(TOTAL);
    expect(screen.getByRole("button", { name: "Tick all" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Untick all" }));
    let dialog = screen.getByRole("dialog", { name: "Untick all" });
    expect(within(dialog).getByText(`Untick all ${TOTAL}? This clears the checklist in this browser.`)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(progress()).toHaveTextContent(`${TOTAL} of ${TOTAL} ticked`);

    await user.click(screen.getByRole("button", { name: "Untick all" }));
    dialog = screen.getByRole("dialog", { name: "Untick all" });
    await user.click(within(dialog).getByRole("button", { name: "Untick all" }));
    expect(progress()).toHaveTextContent(`0 of ${TOTAL} ticked`);
    expect(stored()).toEqual([]);
  });

  it("scrolls to the row its address names", () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    open("/unlocks#achievement-29");
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(row(29));
  });

  // Codex on PR #31: under Unlocked the suggested rows are hidden, so the link had nowhere to go.
  it("shows the row a suggestion links to, even under the Unlocked filter", async () => {
    store([6]);
    const user = open("/unlocks");
    await user.click(screen.getByRole("button", { name: "Unlocked" }));
    const worth = screen.getByRole("region", { name: "Worth unlocking next" });
    const how = within(within(worth).getAllByRole("listitem")[0]!).getAllByRole("link")[1]!;
    const id = Number(/#achievement-(\d+)$/.exec(how.getAttribute("href")!)![1]);
    expect(document.getElementById(`achievement-${id}`)).toBeNull();
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    await user.click(how);
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    expect(scroll).toHaveBeenCalled();
    expect(scroll.mock.contexts.at(-1)).toBe(row(id));
  });
});

describe("the tick box on item, trinket and character pages", () => {
  it("says which achievement unlocks an item, and ticks it from there", async () => {
    const user = open("/items/the-d6");
    expect(screen.getByText("Kill Isaac with Blue Baby (achievement 29)")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "I have this unlocked" }));
    expect(stored()).toEqual([29]);
    expect(screen.getByRole("link", { name: "Open the unlocks checklist" })).toHaveAttribute("href", "/unlocks#achievement-29");
  });

  it("shows a trinket's tick from the saved checklist", () => {
    store([101]);
    open("/trinkets/swallowed-penny");
    expect(screen.getByRole("checkbox", { name: "I have this unlocked" })).toBeChecked();
  });

  it("gives a character its Unlock line", () => {
    open("/characters/magdalene");
    expect(screen.getByText("Have 7 or more max red hearts at one time (achievement 1)")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "I have this unlocked" })).not.toBeChecked();
  });

  it("has no tick box where nothing needs unlocking", () => {
    open("/characters/isaac");
    expect(screen.queryByRole("checkbox", { name: "I have this unlocked" })).not.toBeInTheDocument();
    expect(screen.queryByText("Unlock")).not.toBeInTheDocument();
  });
});

describe("the builder's Locked marks", () => {
  const picker = () => screen.getByRole("combobox", { name: "Add an item or trinket" });
  const d6Option = () => screen.getAllByRole("option").find((o) => within(o).queryByText("The D6"))!;

  it("marks nothing until the checklist is started", async () => {
    const user = open("/");
    await user.type(picker(), "the d6");
    expect(within(d6Option()).queryByText("Locked")).not.toBeInTheDocument();
  });

  it("marks what is still locked once started, and not what is ticked", async () => {
    store([1]);
    const user = open("/");
    await user.type(picker(), "the d6");
    expect(within(d6Option()).getByText("Locked")).toBeInTheDocument();
    await user.clear(picker());
    store([1, 29]);
    window.dispatchEvent(new StorageEvent("storage", { key: UNLOCKS_KEY }));
    await user.type(picker(), "the d6");
    expect(within(d6Option()).queryByText("Locked")).not.toBeInTheDocument();
  });

  it("marks locked suggestions and characters", async () => {
    store([1]);
    const build = { character: null, items: [118], trinkets: [] };
    const locked = suggestAdditions(build, gameData)
      .slice(0, 6)
      .filter((s) => (s.kind === "item" ? gameData.itemById.get(s.id) : gameData.trinketById.get(s.id))?.unlock);
    expect(locked.length).toBeGreaterThan(0);
    const user = open("/?i=118");
    const section = screen.getByRole("region", { name: "One pickup away" });
    expect(within(section).getAllByText("Locked")).toHaveLength(locked.length);

    await user.click(screen.getAllByRole("button", { name: "Choose character" })[0]!);
    const dialog = screen.getByRole("dialog", { name: "Who are you playing?" });
    // Magdalene is ticked (achievement 1); Cain is not.
    expect(within(within(dialog).getByRole("button", { name: /^Magdalene/ })).queryByText("Locked")).toBeNull();
    expect(within(within(dialog).getByRole("button", { name: /^Cain/ })).getByText("Locked")).toBeInTheDocument();
    expect(within(within(dialog).getByRole("button", { name: /^Isaac$/ })).queryByText("Locked")).toBeNull();
  });
});
