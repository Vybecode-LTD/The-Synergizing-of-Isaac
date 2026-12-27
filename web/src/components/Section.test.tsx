import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Section, SectionHead } from "./Section";

// dev plans/contracts/layout-polish.md, rule 2
describe("a section", () => {
  it("is a region named by its heading, with its line, its count and its contents", () => {
    render(
      <Section id="trinkets" title="Trinkets" lede="Small things." aside={<p>1 of 188 ticked</p>}>
        <p>The list</p>
      </Section>,
    );
    const region = within(screen.getByRole("region", { name: "Trinkets" }));
    expect(region.getByRole("heading", { level: 2 })).toHaveAttribute("id", "trinkets");
    // The count sits beside the heading, not in it: a heading list reads "Trinkets".
    expect(region.getByRole("heading", { level: 2 })).toHaveTextContent(/^Trinkets$/);
    expect(region.getByText("Small things.")).toBeInTheDocument();
    expect(region.getByText("1 of 188 ticked")).toBeInTheDocument();
    expect(region.getByText("The list")).toBeInTheDocument();
  });

  it("leaves out the line and the count it was not given", () => {
    const { container } = render(<SectionHead id="plain" title="Plain" />);
    expect(container.querySelector("header")!.children).toHaveLength(1);
  });

  it("is split only when asked", () => {
    const { container, rerender } = render(<Section id="a" title="A" />);
    expect(container.firstChild).toHaveClass("section");
    expect(container.firstChild).not.toHaveClass("section--split");
    rerender(<Section id="a" title="A" split />);
    expect(container.firstChild).toHaveClass("section--split");
  });
});
