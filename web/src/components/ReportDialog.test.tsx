import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { REASONS } from "../api/reports";
import { gameData } from "../engine/data";
import type { Synergy } from "../engine/types";
import { SynergyCard } from "./SynergyCard";

const CURATED = gameData.synergies.find((s) => s.id === "brimstone+tammys-head")!;
const COMMUNITY: Synergy = {
  id: "community-7",
  itemIds: [1, 2],
  trinketIds: [],
  characterSlugs: ["azazel", "lilith"],
  rating: "A",
  description: "Three fast tears a shot.",
  community: true,
};
const BUTTON = { name: "This looks wrong: Brimstone + Tammy's Head" };

/** A stand-in for POST /api/reports: each call takes the next answer, and every body is kept. */
function server(...answers: ([number, unknown] | "offline")[]) {
  const sent: { url: string; method: string | undefined; body: Record<string, unknown> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      sent.push({ url, method: init?.method, body: JSON.parse(String(init?.body)) as Record<string, unknown> });
      const answer = answers[sent.length - 1] ?? [200, { received: true, duplicate: false }];
      if (answer === "offline") throw new TypeError("Failed to fetch");
      return new Response(JSON.stringify(answer[1]), { status: answer[0] });
    }),
  );
  return sent;
}

function show(synergy: Synergy = CURATED) {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <SynergyCard synergy={synergy} />
    </MemoryRouter>,
  );
  return user;
}

const dialog = () => screen.getByRole("dialog", { name: "This looks wrong" });
const details = () => within(dialog()).getByRole("textbox", { name: /What should it say/ });
const link = () => within(dialog()).getByRole("textbox", { name: /Where did you see it/ });
const sendButton = () => within(dialog()).getByRole("button", { name: "Send report" });

afterEach(() => vi.unstubAllGlobals());

describe("This looks wrong", () => {
  it("is on curated and Community cards, named after the synergy, and not on the visitor's own", () => {
    const { unmount } = render(
      <MemoryRouter>
        <SynergyCard synergy={CURATED} />
        <SynergyCard synergy={COMMUNITY} openable={false} />
        <SynergyCard synergy={{ ...CURATED, id: "custom-1", custom: true }} />
      </MemoryRouter>,
    );
    const names = screen.getAllByRole("button", { name: /^This looks wrong/ }).map((b) => b.getAttribute("aria-label"));
    expect(names).toEqual([BUTTON.name, "This looks wrong: The Sad Onion + The Inner Eye as Azazel or Lilith"]);
    unmount();
  });

  it("puts no dialog on the page until it is pressed, and closes again", async () => {
    const user = show();
    expect(document.querySelector("dialog")).toBeNull();
    await user.click(screen.getByRole("button", BUTTON));
    const pieces = within(dialog()).getByRole("list", { name: "The synergy" });
    expect(within(pieces).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Brimstone", "Tammy's Head"]);
    await user.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    // Still on the page, closed: the browser gives the focus back to the button from here (npm run e2e).
    expect(document.querySelectorAll("dialog")).toHaveLength(1);
    await user.click(screen.getByRole("button", BUTTON));
    expect(dialog()).toBeInTheDocument();
  });

  it("sends the id, the reason and the visitor's words, and thanks them", async () => {
    const sent = server();
    const user = show();
    await user.click(screen.getByRole("button", BUTTON));
    expect(within(dialog()).getAllByRole("radio")).toHaveLength(REASONS.length);
    await user.click(within(dialog()).getByRole("radio", { name: "It’s different in Repentance+" }));
    await user.type(details(), "  Fewer lasers there. ");
    await user.type(link(), " https://example.com/wiki ");
    await user.click(sendButton());

    expect(await within(dialog()).findByRole("status")).toHaveTextContent("Sent. Thank you!");
    expect(sent).toEqual([
      {
        url: "/api/reports",
        method: "POST",
        body: {
          synergyId: "brimstone+tammys-head",
          reason: "repentance_plus",
          details: "Fewer lasers there.",
          sourceUrl: "https://example.com/wiki",
          website: "",
        },
      },
    ]);
    const done = within(dialog()).getByRole("button", { name: "Done" });
    expect(done).toHaveFocus(); // the button that was pressed is gone
    await user.click(done);
    expect(screen.queryByRole("dialog")).toBeNull();

    // Opened again it is a fresh form, not the last thank-you.
    await user.click(screen.getByRole("button", BUTTON));
    expect(within(dialog()).getAllByRole("radio").filter((r) => (r as HTMLInputElement).checked)).toEqual([]);
    expect(details()).toHaveValue("");
  });

  it("needs only a reason, and sends no link when none was given", async () => {
    const sent = server();
    const user = show(COMMUNITY);
    await user.click(screen.getByRole("button", { name: /^This looks wrong/ }));
    await user.click(within(dialog()).getByRole("radio", { name: "Rated too high" }));
    await user.click(sendButton());
    await within(dialog()).findByText("Sent. Thank you!");
    expect(sent[0]!.body).toMatchObject({ synergyId: "community-7", reason: "too_high", details: "", sourceUrl: null });
  });

  it("asks for a reason, and for words on Something else, without sending", async () => {
    const sent = server();
    const user = show();
    await user.click(screen.getByRole("button", BUTTON));
    expect(within(dialog()).queryByText("Pick the closest one.")).toBeNull();
    await user.click(sendButton());
    expect(within(dialog()).getByText("Pick the closest one.")).toBeInTheDocument();
    expect(within(dialog()).getByRole("radio", { name: "It doesn’t do this" })).toHaveFocus();

    expect(within(dialog()).getAllByText(/\(optional/)).toHaveLength(2);
    await user.click(within(dialog()).getByRole("radio", { name: "Something else" }));
    expect(within(dialog()).queryByText("Pick the closest one.")).toBeNull();
    expect(within(dialog()).getAllByText(/\(optional/)).toHaveLength(1); // the link; the words are needed now
    await user.type(details(), "   ");
    await user.click(sendButton());
    expect(details()).toHaveFocus();
    expect(details()).toHaveAttribute("aria-invalid", "true");
    expect(details()).toHaveAccessibleDescription("Say what looks wrong, in a sentence or two.");
    expect(sent).toEqual([]);

    await user.type(details(), "The name is out of date.");
    await user.click(sendButton());
    await within(dialog()).findByText("Sent. Thank you!");
    expect(sent).toHaveLength(1);
  });

  it("keeps what was typed when it can't be sent, says why, and sends it on the next try", async () => {
    const gone = "The list has changed since this page loaded. Reload it and try again.";
    const sent = server([404, { detail: { code: "not_listed", message: gone } }], "offline");
    const user = show();
    await user.click(screen.getByRole("button", BUTTON));
    await user.click(within(dialog()).getByRole("radio", { name: "Rated too low" }));
    await user.type(details(), "Words to keep.");
    await user.click(sendButton());
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent(gone);

    await user.click(sendButton());
    expect(await within(dialog()).findByText("It couldn't be sent. Try again in a moment.")).toBeInTheDocument();
    expect(within(dialog()).getByRole("radio", { name: "Rated too low" })).toBeChecked();
    expect(details()).toHaveValue("Words to keep.");

    await user.click(sendButton());
    await within(dialog()).findByText("Sent. Thank you!");
    expect(sent.map((s) => s.body.details)).toEqual(["Words to keep.", "Words to keep.", "Words to keep."]);
  });

  it("sends once however often the button is pressed", async () => {
    let answer: (r: Response) => void = () => {};
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => (answer = resolve)));
    vi.stubGlobal("fetch", fetchMock);
    const user = show();
    await user.click(screen.getByRole("button", BUTTON));
    await user.click(within(dialog()).getByRole("radio", { name: "Rated too low" }));
    await user.click(sendButton());
    const sending = within(dialog()).getByRole("button", { name: "Sending…" });
    expect(sending).toHaveAttribute("aria-disabled", "true");
    await user.click(sending);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    answer(new Response(JSON.stringify({ received: true, duplicate: false }), { status: 200 }));
    await within(dialog()).findByText("Sent. Thank you!");
  });

  it("passes on what a bot put in the hidden box, and hides it from people", async () => {
    const sent = server();
    const user = show();
    await user.click(screen.getByRole("button", BUTTON));
    expect(within(dialog()).queryByRole("textbox", { name: "Website" })).toBeNull();
    const trap = within(dialog()).getByLabelText("Website");
    expect(trap).toHaveAttribute("tabindex", "-1");
    await user.type(trap, "https://spam.example");
    await user.click(within(dialog()).getByRole("radio", { name: "Rated too low" }));
    await user.click(sendButton());
    await within(dialog()).findByText("Sent. Thank you!");
    expect(sent[0]!.body.website).toBe("https://spam.example");
  });
});
