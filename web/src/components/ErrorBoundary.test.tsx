import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { ErrorBoundary } from "./ErrorBoundary";

// The inbox is a file of its own. After a deploy an open tab asks for the last build's, which is gone.
vi.mock("../pages/AdminPage", () => {
  throw new TypeError("Failed to fetch dynamically imported module");
});

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
const broken = () => screen.queryByRole("heading", { level: 1, name: "This page broke" });

let errors: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
  localStorage.clear();
});

describe("a page that breaks", () => {
  it("says so under the site's own menu, and the next page works", async () => {
    const user = userEvent.setup();
    open("/admin");
    expect(await screen.findByRole("alert")).toHaveTextContent("Reloading usually fixes it");
    expect(broken()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload the page" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the builder" })).toHaveAttribute("href", "/");
    expect(errors).toHaveBeenCalled(); // the error is still in the console, for whoever looks

    await user.click(screen.getByRole("link", { name: "Strategies" }));
    expect(broken()).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/strateg/i);
  });

  it("has a main element of its own when the whole site broke", () => {
    const Site = () => {
      throw new Error("no");
    };
    render(
      <ErrorBoundary resetKey="/" outermost>
        <Site />
      </ErrorBoundary>,
    );
    expect(within(screen.getByRole("main")).getByRole("alert")).toBeInTheDocument();
  });

  it("stays broken while the address stays, and tries again when it changes", () => {
    let works = false;
    const Page = () => {
      if (!works) throw new Error("no");
      return <p>Here it is</p>;
    };
    const at = (key: string) => (
      <ErrorBoundary resetKey={key}>
        <Page />
      </ErrorBoundary>
    );
    const { rerender } = render(at("/a"));
    expect(broken()).toBeInTheDocument();
    rerender(at("/b")); // the next page is broken as well
    expect(broken()).toBeInTheDocument();
    works = true;
    rerender(at("/b"));
    expect(broken()).toBeInTheDocument();
    rerender(at("/c"));
    expect(screen.getByText("Here it is")).toBeInTheDocument();
  });
});

describe("what used to empty the whole site", () => {
  it.each(["/#%", "/#100%", "/items/brimstone#%E0%A4%A"])("%s opens its page", (path) => {
    open(path);
    expect(broken()).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Brimstone|synergy builder/);
  });

  it.each(["[null]", '[{"kind":"item"}]', "5", "{}", "null"])("a stored build of %s is an empty build", (stored) => {
    localStorage.setItem("isaac-toys:build:v1", stored);
    open("/items");
    expect(broken()).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("an address still scrolls to the row it names, escapes and all", () => {
    const scrolled = vi.fn();
    const row = document.createElement("div");
    row.id = "a row";
    row.scrollIntoView = scrolled;
    document.body.append(row);
    open("/#a%20row");
    expect(scrolled).toHaveBeenCalledTimes(1);
    row.remove();
  });
});
