import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { gameData } from "../engine/data";
import { Entity, TilePreview } from "./Browse";

// dev plans/contracts/layout-polish.md, rules 5 and 8
describe("the top of a detail page", () => {
  it.each([
    ["Transcendence", true],
    ["Experimental Treatment", true],
    ["Pop! Pop! Hypercoagulation", true],
    ["XIV - Temperance", true],
    // Long, but every word fits beside the picture; nine letters is the most that does.
    ["Mom's Bottle of Pills", false],
    ["Brimstone", false],
  ])("marks a name with a word too long for a phone: %s, %s", (name, long) => {
    render(
      <Entity art={null} name={name}>
        <p>What it does</p>
      </Entity>,
    );
    const heading = screen.getByRole("heading", { level: 1, name });
    if (long) expect(heading).toHaveAttribute("data-long", "true");
    else expect(heading).not.toHaveAttribute("data-long");
  });

  it("sets a boss's name smaller sooner, beside the wider badge", () => {
    render(
      <Entity art={null} frame="none" name="Wormwood">
        <p>What it does</p>
      </Entity>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute("data-long", "true");
  });

  it("has no empty row where there are no tags", () => {
    const { container } = render(
      <Entity art={null} name="The Fool">
        <p>Teleport</p>
      </Entity>,
    );
    expect(container.querySelector(".entity__meta")).toBeNull();
  });
});

describe("the preview on a pool's or a transformation's tile", () => {
  it("shows the first three pickups, each from its own sheet, and nothing to a screen reader", () => {
    const [first, second, , fourth] = gameData.items;
    const trinket = gameData.trinkets[0]!;
    const { container } = render(
      <TilePreview
        pickups={[
          { kind: "item", id: first!.id },
          { kind: "trinket", id: trinket.id },
          { kind: "item", id: second!.id },
          { kind: "item", id: fourth!.id },
        ]}
      />,
    );
    const kinds = [...container.querySelectorAll<HTMLElement>(".sprite")].map((sprite) => sprite.dataset.kind);
    expect(kinds).toEqual(["item", "trinket", "item"]);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows what there is when there are fewer", () => {
    const { container } = render(<TilePreview pickups={[{ kind: "item", id: gameData.items[0]!.id }]} />);
    expect(container.querySelectorAll(".sprite")).toHaveLength(1);
  });
});
