import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Submission } from "../api/admin";
import { App } from "../App";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Reply = [number, unknown] | ((body: unknown) => [number, unknown]);

const FOLD_OFF = { configured: false, checked: 0, run: null, problem: null };

/** A stand-in for the server: answers by "METHOD /path?query", records every call. The fold card asks too:
 * unless a test says otherwise, the site has no GitHub token. */
function server(given: Record<string, Reply>) {
  const routes: Record<string, Reply> = { "GET /api/admin/fold": [200, FOLD_OFF], ...given };
  const calls: { key: string; body: unknown }[] = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url}`;
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ key, body });
    const route = routes[key] ?? routes[key.split("?")[0]!];
    if (!route) return new Response(JSON.stringify({ detail: { code: "not_found", message: `no route ${key}` } }), { status: 404 });
    const [status, reply] = typeof route === "function" ? route(body) : route;
    return new Response(JSON.stringify(reply), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return calls;
}

const SIGNED_IN = { configured: true, signedIn: true, username: "owner" };
const SIGNED_OUT = { configured: true, signedIn: false, username: null };
const COUNTS = { new: 1, approved: 0, rejected: 0, added: 0 };
const SUB: Submission = {
  id: 4,
  createdAt: "2026-11-27T18:00:00+00:00",
  origin: "ai",
  itemIds: [38, 118],
  trinketIds: [],
  characterSlugs: ["azazel"],
  rating: "A",
  description: "Ten lasers in a ring.",
  sourceUrl: "https://example.com/wiki",
  status: "new",
  note: null,
  reviewedAt: null,
  alsoSent: 2,
  onList: ["brimstone+tammys-head"],
  check: null,
};
const CHECK: NonNullable<Submission["check"]> = {
  checkedAt: "2026-11-28T12:00:00+00:00",
  verdict: "repentance_plus_only",
  rating: "C",
  description: "Only in Repentance+: the lasers fire a little longer.",
  why: "The pair is marked r+ on one page and nr+ on the other.",
  pages: [
    { title: "Tammy's Head", revision: 111 },
    { title: "Brimstone", revision: 222 },
  ],
  quotes: [
    { page: "Brimstone", text: "{{i|Tammy's Head|r+}}: Ten lasers.", found: true },
    { page: "Brimstone", text: "Made up by the model.", found: false },
  ],
};
const inbox = (subs: Submission[] = [SUB], counts = COUNTS) => [200, { submissions: subs, counts }] as Reply;

async function openAdmin() {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/admin"]}>
      <App />
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { level: 1, name: "Synergy inbox" });
  return user;
}

describe("admin inbox", () => {
  it("explains how to set it up when the site has no admin", async () => {
    server({ "GET /api/admin/session": [200, { configured: false, signedIn: false, username: null }] });
    await openAdmin();
    expect(await screen.findByRole("heading", { name: "The inbox isn’t set up on this site" })).toBeInTheDocument();
    expect(screen.getByText("ADMIN_PASSWORD_HASH")).toBeInTheDocument();
    expect(document.title).toBe("Synergy Inbox | isaac.toys");
  });

  it("says so when the server doesn't answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await openAdmin();
    expect(await screen.findByText(/The inbox didn’t answer/)).toBeInTheDocument();
  });

  it("signs in, shows the wrong-login message, and clears the password", async () => {
    let tries = 0;
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_OUT],
      "POST /api/admin/login": () =>
        ++tries === 1
          ? [401, { detail: { code: "wrong_login", message: "That username and password don't match." } }]
          : [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox(),
    });
    const user = await openAdmin();
    const form = await screen.findByRole("form", { name: "Sign in" });
    await user.type(within(form).getByLabelText("Username"), "owner");
    await user.type(within(form).getByLabelText("Password"), "wrong one");
    await user.click(within(form).getByRole("button", { name: "Sign in" }));
    expect(await within(form).findByRole("alert")).toHaveTextContent("That username and password don't match.");
    expect(within(form).getByLabelText("Password")).toHaveValue("");

    await user.type(within(form).getByLabelText("Password"), "the right one, long enough");
    await user.click(within(form).getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Ten lasers in a ring.")).toBeInTheDocument();
    expect(calls.find((c) => c.key === "POST /api/admin/login")?.body).toEqual({ username: "owner", password: "wrong one" });
  });

  it("shows what the owner needs to judge a submission", async () => {
    server({ "GET /api/admin/session": [200, SIGNED_IN], "GET /api/admin/submissions?status=new": inbox() });
    await openAdmin();
    const card = (await screen.findByText("Ten lasers in a ring.")).closest("article")!;
    expect(within(card).getByRole("heading", { level: 3 })).toHaveTextContent("Tammy's Head+BrimstoneasAzazel");
    expect(within(card).getByText("Found by the AI")).toBeInTheDocument();
    expect(within(card).getByText("Also sent 2 more times")).toBeInTheDocument();
    expect(within(card).getByText(/already has these pickups \(brimstone\+tammys-head\)/)).toBeInTheDocument();
    const link = within(card).getByRole("link", { name: "https://example.com/wiki" });
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow ugc");
    expect(screen.getByRole("button", { name: /New\s*1/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("publishes, rejects and deletes (deleting takes a second click)", async () => {
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox(),
      "PATCH /api/admin/submissions/4": [200, SUB],
      "DELETE /api/admin/submissions/4": [200, { deleted: 4 }],
    });
    const user = await openAdmin();
    await screen.findByText("Ten lasers in a ring.");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await user.click(screen.getByRole("button", { name: "Reject" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(calls.some((c) => c.key.startsWith("DELETE"))).toBe(false);
    await user.click(screen.getByRole("button", { name: "Really delete" }));
    const writes = calls.filter((c) => !c.key.startsWith("GET"));
    expect(writes).toEqual([
      { key: "PATCH /api/admin/submissions/4", body: { status: "approved" } },
      { key: "PATCH /api/admin/submissions/4", body: { status: "rejected" } },
      { key: "DELETE /api/admin/submissions/4", body: undefined },
    ]);
  });

  it("edits the words and rating before publishing", async () => {
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox(),
      "PATCH /api/admin/submissions/4": [200, SUB],
    });
    const user = await openAdmin();
    await screen.findByText("Ten lasers in a ring.");
    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.click(screen.getByRole("radio", { name: "S" }));
    const text = screen.getByRole("textbox", { name: "Description" });
    await user.clear(text);
    await user.type(text, "Checked: ten lasers.");
    await user.type(screen.getByRole("textbox", { name: /Note to yourself/ }), "wiki, 2026-11");
    await user.click(screen.getByRole("button", { name: "Save and publish" }));
    // Found by name: the inbox and the fold card both look again after a change (Codex, PR #21).
    await vi.waitFor(() =>
      expect(calls.filter((c) => c.key === "PATCH /api/admin/submissions/4")).toEqual([
        {
          key: "PATCH /api/admin/submissions/4",
          body: { rating: "S", description: "Checked: ten lasers.", note: "wiki, 2026-11", status: "approved" },
        },
      ]),
    );
  });

  it("switches tabs, and offers the export once something is live", async () => {
    const approved = { ...SUB, id: 5, status: "approved" as const, onList: [], description: "Approved one." };
    const counts = { new: 1, approved: 1, rejected: 0, added: 0 };
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox([SUB], counts),
      "GET /api/admin/submissions?status=approved": inbox([approved], counts),
      "GET /api/admin/export": [200, { entries: [{ id: "x" }], submissions: [] }],
      "PATCH /api/admin/submissions/5": [200, SUB],
    });
    const user = await openAdmin();
    expect(await screen.findByRole("heading", { name: "1 live on the site" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Live\s*1/ }));
    expect(await screen.findByText("Approved one.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publish" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copy JSON" }));
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    // user-event gives the page a clipboard of its own; read back what was copied.
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({ entries: [{ id: "x" }], submissions: [] });

    // A live one can be taken off the site again.
    await user.click(screen.getByRole("button", { name: "Unpublish" }));
    expect(calls.filter((c) => c.key === "PATCH /api/admin/submissions/5").map((c) => c.body)).toEqual([{ status: "new" }]);
  });

  it("downloads the export as a file", async () => {
    const counts = { new: 0, approved: 1, rejected: 0, added: 0 };
    server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox([], counts),
      "GET /api/admin/export": [200, { entries: [], submissions: [] }],
    });
    URL.createObjectURL = vi.fn(() => "blob:export");
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const user = await openAdmin();
    expect(await screen.findByText(/Nothing here yet/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Download export" }));
    await vi.waitFor(() => expect(click).toHaveBeenCalled());
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toMatch(/^isaac-toys-submissions-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it("goes back to the sign-in form when the session has ended", async () => {
    server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": [401, { detail: { code: "signed_out", message: "Sign in first." } }],
    });
    await openAdmin();
    expect(await screen.findByRole("form", { name: "Sign in" })).toBeInTheDocument();
  });

  it("signs out", async () => {
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox([]),
      "POST /api/admin/logout": [200, SIGNED_OUT],
    });
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("form", { name: "Sign in" })).toBeInTheDocument();
    expect(calls.map((c) => c.key)).toContain("POST /api/admin/logout");
  });

  it("handles a reviewed submission with a trinket: back to new, plain save, cancel", async () => {
    const rejected: Submission = { ...SUB, id: 9, status: "rejected", itemIds: [118], trinketIds: [39], characterSlugs: [], onList: [] };
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox([rejected]),
      "PATCH /api/admin/submissions/9": [200, rejected],
    });
    const user = await openAdmin();
    const card = (await screen.findByText("Ten lasers in a ring.")).closest("article")!;
    expect(within(card).getByRole("heading", { level: 3 })).toHaveTextContent("Brimstone+Cancer");
    expect(within(card).queryByRole("button", { name: "Reject" })).not.toBeInTheDocument();
    await user.click(within(card).getByRole("button", { name: "Back to new" }));

    await user.click(within(card).getByRole("button", { name: "Edit" }));
    await user.click(within(card).getByRole("button", { name: "Cancel" }));
    expect(within(card).queryByRole("textbox", { name: "Description" })).not.toBeInTheDocument();
    await user.click(within(card).getByRole("button", { name: "Edit" }));
    await user.click(within(card).getByRole("button", { name: "Save" }));
    expect(calls.filter((c) => c.key === "PATCH /api/admin/submissions/9").map((c) => c.body)).toEqual([
      { status: "new" },
      { rating: "A", description: "Ten lasers in a ring.", note: "" },
    ]);
  });

  it("goes back to the sign-in form when the session ends in the middle of a change", async () => {
    server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox(),
      "PATCH /api/admin/submissions/4": [401, { detail: { code: "signed_out", message: "Sign in first." } }],
    });
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: "Publish" }));
    expect(await screen.findByRole("form", { name: "Sign in" })).toBeInTheDocument();
  });

  it("stays signed in, and says so, when the sign-out never reached the server", async () => {
    // CodeRabbit, PR #12: showing the sign-in form here hid a session that was still valid.
    server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox([]),
      "POST /api/admin/logout": [500, null],
    });
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't confirm the sign-out. Your session may still be active.");
    expect(screen.queryByRole("form", { name: "Sign in" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  it("says the same when the sign-out request never left", async () => {
    const routed = server({ "GET /api/admin/session": [200, SIGNED_IN], "GET /api/admin/submissions?status=new": inbox([]) });
    const base = vi.mocked(fetch);
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) =>
        url.endsWith("/logout") ? Promise.reject(new TypeError("offline")) : base(url, init),
      ),
    );
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't confirm the sign-out.");
    expect(screen.queryByRole("form", { name: "Sign in" })).not.toBeInTheDocument();
    expect(routed.length).toBeGreaterThan(0);
  });

  it("refreshes the tab on screen when a change finishes, not the tab it started on", async () => {
    // CodeRabbit, PR #12 (follow-up): the refresh after a change used the tab captured when it began.
    let finish: (() => void) | undefined;
    const live = { ...SUB, id: 8, status: "approved" as const, description: "A live one." };
    const rejected = { ...SUB, id: 9, status: "rejected" as const, description: "A rejected one." };
    const counts = { new: 0, approved: 1, rejected: 1, added: 0 };
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox([], counts),
      "GET /api/admin/submissions?status=approved": inbox([live], counts),
      "GET /api/admin/submissions?status=rejected": inbox([rejected], counts),
    });
    const base = vi.mocked(fetch);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (init?.method === "PATCH") {
          await new Promise<void>((resolve) => (finish = resolve));
          return new Response(JSON.stringify(live));
        }
        return base(url, init);
      }),
    );
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: /^Live/ }));
    await user.click(await screen.findByRole("button", { name: "Unpublish" }));
    await user.click(screen.getByRole("button", { name: /^Rejected/ }));
    expect(await screen.findByText("A rejected one.")).toBeInTheDocument();
    const before = calls.length;
    finish?.();
    // Wait for the refresh the finished change makes, then check which tab it asked for and what is shown.
    // Only the inbox's own requests: the fold card looks again after a change too (Codex, PR #21).
    const inboxAfter = () => calls.slice(before).filter((c) => c.key.startsWith("GET /api/admin/submissions"));
    await vi.waitFor(() => expect(inboxAfter().length).toBeGreaterThan(0));
    expect(inboxAfter().map((c) => c.key)).toEqual(["GET /api/admin/submissions?status=rejected"]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByText("A rejected one.")).toBeInTheDocument();
    expect(screen.queryByText("A live one.")).not.toBeInTheDocument();
  });

  it("locks the draft while its Save is on its way", async () => {
    // CodeRabbit, PR #12 (follow-up): fields and Cancel stayed live, though nothing typed then is in that request.
    let finish: (() => void) | undefined;
    server({ "GET /api/admin/session": [200, SIGNED_IN], "GET /api/admin/submissions?status=new": inbox() });
    const base = vi.mocked(fetch);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (init?.method === "PATCH") {
          await new Promise<void>((resolve) => (finish = resolve));
          return new Response(JSON.stringify(SUB));
        }
        return base(url, init);
      }),
    );
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("textbox", { name: "Description" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: /Note to yourself/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "S" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("aria-disabled", "true");
    finish?.();
    await vi.waitFor(() => expect(screen.getByRole("textbox", { name: "Description" })).toBeEnabled());
  });

  it("holds Edit and Delete too while a change is on its way", async () => {
    let finish: (() => void) | undefined;
    server({ "GET /api/admin/session": [200, SIGNED_IN], "GET /api/admin/submissions?status=new": inbox() });
    const base = vi.mocked(fetch);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (init?.method === "PATCH") {
          await new Promise<void>((resolve) => (finish = resolve));
          return new Response(JSON.stringify(SUB));
        }
        return base(url, init);
      }),
    );
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: "Publish" }));
    for (const name of ["Edit", "Delete"]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute("aria-disabled", "true");
    }
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.queryByRole("textbox", { name: "Description" })).not.toBeInTheDocument();
    finish?.();
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Edit" })).toHaveAttribute("aria-disabled", "false"));
  });

  it("drops the draft on Cancel", async () => {
    // CodeRabbit, PR #12: a cancelled edit came back on the next Edit and was sent by Save.
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox(),
      "PATCH /api/admin/submissions/4": [200, SUB],
    });
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    await user.type(screen.getByRole("textbox", { name: "Description" }), " cancelled words");
    await user.click(screen.getByRole("radio", { name: "D" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue("Ten lasers in a ring.");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(calls.find((c) => c.key.startsWith("PATCH"))?.body).toEqual({ rating: "A", description: "Ten lasers in a ring.", note: "" });
  });

  it("runs one change at a time", async () => {
    // CodeRabbit, PR #12: Publish then Reject could both be in flight, and the slower one won.
    let finish: (() => void) | undefined;
    const patches: unknown[] = [];
    const base = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox(),
    });
    const routed = vi.mocked(fetch);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (init?.method === "PATCH") {
          patches.push(JSON.parse(String(init.body)));
          await new Promise<void>((resolve) => (finish = resolve));
          return new Response(JSON.stringify(SUB));
        }
        return routed(url, init);
      }),
    );
    const user = await openAdmin();
    await user.click(await screen.findByRole("button", { name: "Publish" }));
    await user.click(screen.getByRole("button", { name: "Reject" }));
    expect(patches).toEqual([{ status: "approved" }]);
    finish?.();
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Reject" })).not.toHaveAttribute("aria-disabled", "true"));
    expect(base.filter((c) => c.key.startsWith("GET /api/admin/submissions")).length).toBeGreaterThan(1);
  });

  it("ignores an answer for a tab that is no longer chosen", async () => {
    // CodeRabbit, PR #12: a slow Live list arriving after Rejected was chosen replaced it.
    let releaseLive: (() => void) | undefined;
    const live = { ...SUB, id: 8, status: "approved" as const, description: "A live one." };
    const rejected = { ...SUB, id: 9, status: "rejected" as const, description: "A rejected one." };
    const routed = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox([]),
      "GET /api/admin/submissions?status=rejected": inbox([rejected]),
    });
    const base = vi.mocked(fetch);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.endsWith("status=approved")) {
          await new Promise<void>((resolve) => (releaseLive = resolve));
          return new Response(JSON.stringify({ submissions: [live], counts: COUNTS }));
        }
        return base(url, init);
      }),
    );
    const user = await openAdmin();
    await screen.findByText(/Nothing here yet/);
    await user.click(screen.getByRole("button", { name: /Live/ }));
    await user.click(screen.getByRole("button", { name: /Rejected/ }));
    expect(await screen.findByText("A rejected one.")).toBeInTheDocument();
    releaseLive?.();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByText("A rejected one.")).toBeInTheDocument();
    expect(screen.queryByText("A live one.")).not.toBeInTheDocument();
    expect(routed.length).toBeGreaterThan(0);
  });

  it("says so when the inbox or the export can't be loaded", async () => {
    server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": [500, null],
      "GET /api/admin/submissions?status=all": inbox([], { new: 0, approved: 2, rejected: 0, added: 0 }),
      "GET /api/admin/export": [500, { detail: { code: "x", message: "Export broke." } }],
    });
    const user = await openAdmin();
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't work. Try again in a moment.");
    await user.click(screen.getByRole("button", { name: "All" }));
    await user.click(await screen.findByRole("button", { name: "Download export" }));
    expect(await screen.findByText("Export broke.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy JSON" }));
    expect(screen.getAllByText("Export broke.").length).toBeGreaterThan(0);
  });

  it("shows an error it didn't expect without losing the inbox", async () => {
    server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox(),
      "PATCH /api/admin/submissions/4": [500, null],
    });
    const user = await openAdmin();
    await screen.findByText("Ten lasers in a ring.");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't work. Try again in a moment.");
    expect(screen.getByText("Ten lasers in a ring.")).toBeInTheDocument();
  });

  it("checks a submission against the wiki and puts the checked words in the editor", async () => {
    let checked = false;
    const calls = server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": () => [200, { submissions: [checked ? { ...SUB, check: CHECK } : SUB], counts: COUNTS }],
      "POST /api/admin/submissions/4/check": () => {
        checked = true;
        return [200, { ...SUB, check: CHECK }];
      },
      "PATCH /api/admin/submissions/4": [200, SUB],
    });
    const user = await openAdmin();
    await screen.findByText("Ten lasers in a ring.");
    expect(screen.getByText("Not checked against the wiki")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Check against the wiki" }));

    const panel = await screen.findByRole("region", { name: "Wiki check" });
    expect(within(panel).getByText("Repentance+ only")).toBeInTheDocument();
    expect(within(panel).getByText(CHECK.description)).toBeInTheDocument();
    expect(within(panel).getByText(CHECK.why)).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: /Tammy's Head, revision 111/ })).toHaveAttribute(
      "href",
      "https://bindingofisaacrebirth.wiki.gg/wiki/Tammy's_Head?oldid=111",
    );
    // A line the server couldn't find on the page is flagged, so an invented quote can't pass for evidence.
    const quotes = within(panel).getAllByRole("listitem").filter((li) => li.closest(".admin-check__quotes"));
    expect(quotes.map((li) => li.dataset.found)).toEqual(["true", "false"]);
    expect(within(panel).getByText(/Not found on the page/)).toBeInTheDocument();
    expect(screen.getByText("Checked against the wiki")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Use this wording" }));
    expect(screen.getByRole("radio", { name: "C" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue(CHECK.description);
    await user.click(screen.getByRole("button", { name: "Save and publish" }));
    expect(calls.filter((c) => c.key === "PATCH /api/admin/submissions/4").map((c) => c.body)).toEqual([
      { rating: "C", description: CHECK.description, note: "", status: "approved" },
    ]);
  });

  it("says why a check didn't happen", async () => {
    server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox(),
      "POST /api/admin/submissions/4/check": [
        502,
        { detail: { code: "wiki_unreachable", message: "The wiki couldn't be read just now. Try again in a moment." } },
      ],
    });
    const user = await openAdmin();
    await screen.findByText("Ten lasers in a ring.");
    await user.click(screen.getByRole("button", { name: "Check against the wiki" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The wiki couldn't be read just now.");
    expect(screen.queryByRole("region", { name: "Wiki check" })).not.toBeInTheDocument();
  });

  it("says a live synergy without a check stays Community", async () => {
    const live = { ...SUB, id: 5, status: "approved" as const, onList: [] };
    server({
      "GET /api/admin/session": [200, SIGNED_IN],
      "GET /api/admin/submissions?status=new": inbox([live], { new: 0, approved: 1, rejected: 0, added: 0 }),
    });
    await openAdmin();
    expect(await screen.findByText(/stays Community until it is checked/)).toBeInTheDocument();
    expect(screen.getByText(/every Monday or when you run it/)).toBeInTheDocument();
    // The by-hand route names every step to the live site (CodeRabbit, PR #14).
    expect(screen.getByText(/open a pull request/)).toBeInTheDocument();
  });
});

describe("weekly fold", () => {
  const RUN_URL = "https://github.com/Vybecode-LTD/The-Synergizing-of-Isaac/actions/runs/1";
  const run = (state: string, trigger = "schedule") => ({ state, trigger, startedAt: "2026-11-30T09:17:03Z", url: RUN_URL });
  const fold = (over: Record<string, unknown> = {}) => [200, { configured: true, checked: 9, run: run("passed"), problem: null, ...over }] as Reply;
  const card = () => screen.getByRole("region", { name: "Weekly fold" });
  const findCard = () => screen.findByRole("region", { name: "Weekly fold" });
  const signedIn = (extra: Record<string, Reply>) =>
    server({ "GET /api/admin/session": [200, SIGNED_IN], "GET /api/admin/submissions?status=new": inbox(), ...extra });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows how many checked synergies wait and the last run, linked to GitHub", async () => {
    signedIn({ "GET /api/admin/fold": fold() });
    await openAdmin();
    expect(await screen.findByText("9 checked synergies are waiting to move into the curated list.")).toBeInTheDocument();
    expect(within(card()).getByRole("status")).toHaveTextContent(/^Latest run: Passed, Monday’s run, .+\. View it on GitHub$/);
    expect(within(card()).getByRole("link", { name: "View it on GitHub" })).toHaveAttribute("href", RUN_URL);
  });

  it("says a run with nothing checked only saves the backup, and names one by hand", async () => {
    signedIn({ "GET /api/admin/fold": fold({ checked: 0, run: run("failed", "manual") }) });
    await openAdmin();
    expect(await screen.findByText("Nothing checked is waiting, so a run now only saves the backup.")).toBeInTheDocument();
    expect(within(card()).getByRole("status")).toHaveTextContent(/^Latest run: Failed, started by hand, /);
  });

  it("asks before starting, starts only on Yes, and sends nothing but the click", async () => {
    const calls = signedIn({ "GET /api/admin/fold": fold(), "POST /api/admin/fold": [202, { started: true }] });
    const user = await openAdmin();
    const runNow = await within(await findCard()).findByRole("button", { name: "Run it now" });

    await user.click(runNow);
    const question = within(card()).getByRole("group", { name: "Run the weekly fold now?" });
    expect(question).toHaveTextContent("This merges into main and deploys isaac.toys.");
    expect(within(question).getByRole("button", { name: "Yes, run it" })).toHaveFocus();
    await user.click(within(question).getByRole("button", { name: "Cancel" }));
    expect(within(card()).getByRole("button", { name: "Run it now" })).toHaveFocus();
    expect(calls.filter((c) => c.key === "POST /api/admin/fold")).toEqual([]);

    await user.click(within(card()).getByRole("button", { name: "Run it now" }));
    await user.click(within(card()).getByRole("button", { name: "Yes, run it" }));
    await vi.waitFor(() => expect(calls.filter((c) => c.key === "POST /api/admin/fold")).toEqual([{ key: "POST /api/admin/fold", body: undefined }]));
    expect(await within(card()).findByText(/Started a new one: GitHub lists it within a minute\./)).toBeInTheDocument();
    // Until GitHub lists the new run, the button waits: a second press can't queue another.
    const waiting = within(card()).getByRole("button", { name: "Run it now" });
    expect(waiting).toHaveAttribute("aria-disabled", "true");
    await user.click(waiting);
    expect(within(card()).queryByRole("group")).not.toBeInTheDocument();
  });

  it("waits while a run is going, looks again every 10 seconds, and stops once it ends", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    let asked = 0;
    signedIn({ "GET /api/admin/fold": () => [200, { configured: true, checked: 9, run: run(++asked < 3 ? "running" : "passed", "manual"), problem: null }] });
    const user = await openAdmin();
    const button = await within(await findCard()).findByRole("button", { name: "Running…" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await user.click(button);
    expect(within(card()).queryByRole("group")).not.toBeInTheDocument();

    await vi.advanceTimersByTimeAsync(10_000);
    await vi.waitFor(() => expect(asked).toBe(2));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await within(card()).findByText("Passed")).toBeInTheDocument();
    expect(within(card()).getByRole("button", { name: "Run it now" })).not.toHaveAttribute("aria-disabled", "true");
    await vi.advanceTimersByTimeAsync(30_000);
    expect(asked).toBe(3);
  });

  it("clears a failed look-again once the next one answers", async () => {
    // Found in the browser: a refresh that failed while the server restarted left its error up for good.
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    let asked = 0;
    signedIn({
      "GET /api/admin/fold": () =>
        ++asked === 2 ? [500, null] : [200, { configured: true, checked: 9, run: run("running", "manual"), problem: null }],
    });
    await openAdmin();
    await within(await findCard()).findByRole("button", { name: "Running…" });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await within(card()).findByRole("alert")).toHaveTextContent("That didn't work. Try again in a moment.");
    await vi.advanceTimersByTimeAsync(10_000);
    await vi.waitFor(() => expect(asked).toBe(3));
    await vi.waitFor(() => expect(within(card()).queryByRole("alert")).not.toBeInTheDocument());
  });

  it("keeps looking when GitHub can't be reached mid-run, and shows the end once it can (Codex, PR #21)", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    let asked = 0;
    signedIn({
      "GET /api/admin/fold": () => {
        asked += 1;
        if (asked === 2) return [200, { configured: true, checked: 9, run: null, problem: "github_unreachable" }];
        return [200, { configured: true, checked: 9, run: run(asked < 2 ? "running" : "passed", "manual"), problem: null }];
      },
    });
    await openAdmin();
    await within(await findCard()).findByRole("button", { name: "Running…" });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await within(card()).findByRole("alert")).toHaveTextContent("GitHub couldn't be reached just now.");
    // The run GitHub last showed is still the one going: the button waits and the card keeps looking.
    expect(within(card()).getByRole("button", { name: "Running…" })).toHaveAttribute("aria-disabled", "true");
    await vi.advanceTimersByTimeAsync(10_000);
    await vi.waitFor(() => expect(asked).toBe(3));
    expect(await within(card()).findByText("Passed")).toBeInTheDocument();
    expect(within(card()).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ignores an older look that answers after a newer one (CodeRabbit, PR #21)", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const before = { configured: true, checked: 0, run: run("passed"), problem: null };
    const after = { configured: true, checked: 1, run: run("running", "manual"), problem: null };
    signedIn({ "PATCH /api/admin/submissions/4": [200, SUB] });
    const base = vi.mocked(fetch);
    let looks = 0;
    let release: (() => void) | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url !== "/api/admin/fold" || init?.method !== "GET") return base(url, init);
        const look = ++looks;
        if (look === 2) await new Promise<void>((resolve) => (release = resolve)); // slow, and stale by the end
        return new Response(JSON.stringify(look >= 3 ? after : before));
      }),
    );
    const user = await openAdmin();
    await within(await findCard()).findByText(/only saves the backup/);
    await screen.findByText("Ten lasers in a ring.");
    await user.click(screen.getByRole("button", { name: "Publish" })); // look 2 waits
    await vi.waitFor(() => expect(looks).toBe(2));
    await user.click(screen.getByRole("button", { name: "Reject" })); // look 3 answers first
    expect(await within(card()).findByText("1 checked synergy is waiting to move into the curated list.")).toBeInTheDocument();
    release?.();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(within(card()).getByText("1 checked synergy is waiting to move into the curated list.")).toBeInTheDocument();
    expect(within(card()).getByRole("button", { name: "Running…" })).toHaveAttribute("aria-disabled", "true");
  });

  it("keeps a newer look's failure when an older look answers after it (CodeRabbit, PR #21)", async () => {
    const first = { configured: true, checked: 0, run: run("passed"), problem: null };
    const older = { configured: true, checked: 5, run: run("passed"), problem: null };
    signedIn({ "PATCH /api/admin/submissions/4": [200, SUB] });
    const base = vi.mocked(fetch);
    let looks = 0;
    let release: (() => void) | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url !== "/api/admin/fold" || init?.method !== "GET") return base(url, init);
        const look = ++looks;
        if (look === 2) {
          await new Promise<void>((resolve) => (release = resolve)); // slow: answers after look 3
          return new Response(JSON.stringify(older));
        }
        if (look === 3) return new Response(JSON.stringify(null), { status: 500 }); // newer, and fails first
        return new Response(JSON.stringify(first));
      }),
    );
    const user = await openAdmin();
    await within(await findCard()).findByText(/only saves the backup/);
    await screen.findByText("Ten lasers in a ring.");
    await user.click(screen.getByRole("button", { name: "Publish" })); // look 2 waits
    await vi.waitFor(() => expect(looks).toBe(2));
    await user.click(screen.getByRole("button", { name: "Reject" })); // look 3 fails
    expect(await within(card()).findByRole("alert")).toHaveTextContent("That didn't work. Try again in a moment.");
    release?.();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(within(card()).getByRole("alert")).toHaveTextContent("That didn't work. Try again in a moment.");
    expect(within(card()).queryByText(/^5 checked synergies/)).not.toBeInTheDocument();
  });

  it("updates what's waiting after a change in the inbox (Codex, PR #21)", async () => {
    let asked = 0;
    signedIn({
      "GET /api/admin/fold": () => [200, { configured: true, checked: ++asked === 1 ? 0 : 1, run: run("passed"), problem: null }],
      "PATCH /api/admin/submissions/4": [200, SUB],
    });
    const user = await openAdmin();
    expect(await within(await findCard()).findByText(/only saves the backup/)).toBeInTheDocument();
    await screen.findByText("Ten lasers in a ring.");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(await within(card()).findByText("1 checked synergy is waiting to move into the curated list.")).toBeInTheDocument();
  });

  it("says how to set it up when the site has no token", async () => {
    signedIn({});
    await openAdmin();
    expect(await within(await findCard()).findByText("GITHUB_FOLD_TOKEN")).toBeInTheDocument();
    expect(within(card()).queryByRole("button")).not.toBeInTheDocument();
  });

  it("says when GitHub refuses the token", async () => {
    signedIn({ "GET /api/admin/fold": fold({ run: null, problem: "token_refused" }) });
    await openAdmin();
    expect(await within(await findCard()).findByRole("alert")).toHaveTextContent(
      "GitHub refused the token. It may have expired",
    );
  });

  it("says so when the card can't load, and keeps the inbox", async () => {
    signedIn({ "GET /api/admin/fold": [500, null] });
    await openAdmin();
    expect(await within(await findCard()).findByRole("alert")).toHaveTextContent("That didn't work. Try again in a moment.");
    expect(within(card()).queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("Ten lasers in a ring.")).toBeInTheDocument();
  });

  const ended: Reply = [401, { detail: { code: "signed_out", message: "Sign in first." } }];
  it.each<[string, Record<string, Reply>]>([
    ["loading the card", { "GET /api/admin/fold": ended }],
    ["starting a run", { "GET /api/admin/fold": fold(), "POST /api/admin/fold": ended }],
  ])("goes back to sign-in when the session has ended while %s", async (_, routes) => {
    signedIn(routes);
    const user = await openAdmin();
    if (routes["POST /api/admin/fold"]) {
      await user.click(await within(await findCard()).findByRole("button", { name: "Run it now" }));
      await user.click(within(card()).getByRole("button", { name: "Yes, run it" }));
    }
    expect(await screen.findByRole("form", { name: "Sign in" })).toBeInTheDocument();
  });

  it("shows the server's reason when a start is refused", async () => {
    signedIn({
      "GET /api/admin/fold": fold(),
      "POST /api/admin/fold": [409, { detail: { code: "running", message: "A run is already going. Wait for it to finish." } }],
    });
    const user = await openAdmin();
    await user.click(await within(await findCard()).findByRole("button", { name: "Run it now" }));
    await user.click(within(card()).getByRole("button", { name: "Yes, run it" }));
    expect(await within(card()).findByRole("alert")).toHaveTextContent("A run is already going. Wait for it to finish.");
  });
});
