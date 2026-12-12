import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReportList, ReportRow, Submission } from "../api/admin";
import { App } from "../App";

afterEach(() => vi.unstubAllGlobals());

type Answer = [number, unknown];
type Route = Answer | ((body: unknown) => Answer | Promise<Answer>);

/** A stand-in for the server: answers by "METHOD /path?query" and keeps every call but the fold card's. */
function server(routes: Record<string, Route>) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${url}`;
      if (url === "/api/admin/fold") return new Response(JSON.stringify({ configured: false, checked: 0, run: null, problem: null }));
      const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push(body === undefined ? key : `${key} ${JSON.stringify(body)}`);
      const route = routes[key];
      if (!route) throw new Error(`no route ${key}`);
      const [status, reply] = typeof route === "function" ? await route(body) : route;
      return new Response(JSON.stringify(reply), { status });
    }),
  );
  return calls;
}

const NOW = { id: "brimstone+tammys-head", rating: "S" as const, description: "Ten lasers in a ring." };
const REPORT: ReportRow = {
  id: 3,
  createdAt: "2026-12-12T18:00:00+00:00",
  synergyId: "brimstone+tammys-head",
  itemIds: [38, 118],
  trinketIds: [],
  characterSlugs: [],
  reason: "no_effect",
  details: "I only ever see one laser.",
  sourceUrl: "https://example.com/clip",
  status: "new",
  closedAt: null,
  alsoReported: 2,
  reported: { rating: NOW.rating, description: NOW.description },
  now: NOW,
};
const COMMUNITY: ReportRow = {
  ...REPORT,
  id: 4,
  synergyId: "community-7",
  itemIds: [1, 2],
  characterSlugs: ["azazel"],
  reason: "too_high",
  details: null,
  sourceUrl: null,
  alsoReported: 0,
  reported: { rating: "A", description: "Three fast tears a shot." },
  now: { id: "community-7", rating: "A", description: "Three fast tears a shot." },
};
const LIVE: Submission = {
  id: 7,
  createdAt: "2026-12-01T18:00:00+00:00",
  origin: "visitor",
  itemIds: [1, 2],
  trinketIds: [],
  characterSlugs: ["azazel"],
  rating: "A",
  description: "The card in the Live tab.",
  sourceUrl: null,
  status: "approved",
  note: null,
  reviewedAt: null,
  alsoSent: 0,
  onList: [],
  check: null,
};

const inbox = (submissions: Submission[] = [], reports = 2): Answer => [
  200,
  { submissions, counts: { new: 0, approved: 1, rejected: 0, added: 0 }, reports },
];
const list = (reports: ReportRow[], counts: ReportList["counts"] = { new: reports.length, fixed: 0, kept: 0 }): Answer => [
  200,
  { reports, counts },
];
const SIGNED_IN = {
  "GET /api/admin/session": [200, { configured: true, signedIn: true, username: "owner" }] as Answer,
  "GET /api/admin/submissions?status=new": inbox(),
};

const inboxTabs = () => screen.getByRole("navigation", { name: "Inbox" });
const reportTabs = () => screen.getByRole("navigation", { name: "Reports by status" });
const reportsTab = () => within(inboxTabs()).getByRole("button", { name: /^Reports/ });
const card = (text: string | RegExp) => screen.getByText(text).closest("article")!;

async function openReports() {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/admin"]}>
      <App />
    </MemoryRouter>,
  );
  await screen.findByText("Nothing here yet. New submissions land in this tab.");
  expect(reportsTab()).toHaveTextContent("Reports2"); // the count comes with the inbox, before the tab is opened
  await user.click(reportsTab());
  return user;
}

describe("the Reports tab", () => {
  it("shows what the site says now beside what the visitor said", async () => {
    server({ ...SIGNED_IN, "GET /api/admin/reports?status=new": list([COMMUNITY, REPORT]) });
    await openReports();
    await screen.findByRole("heading", { level: 2, name: "Reports" });
    expect(reportsTab()).toHaveAttribute("aria-pressed", "true");
    expect(within(inboxTabs()).getByRole("button", { name: /^New/ })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("heading", { name: "1 live on the site" })).toBeNull(); // the export is the inbox's

    const curated = card("I only ever see one laser.");
    expect(within(curated).getByRole("heading", { level: 3 })).toHaveTextContent("Tammy's Head+Brimstone");
    expect(within(curated).getByText("Ten lasers in a ring.")).toBeInTheDocument();
    expect(within(curated).getByText("brimstone+tammys-head").tagName).toBe("CODE");
    expect(within(curated).getByText("Also reported 2 more times")).toBeInTheDocument();
    const said = within(curated).getByRole("region", { name: "The report" });
    expect(said).toHaveTextContent("A visitor said: It doesn’t do this");
    const given = within(said).getByRole("link", { name: "https://example.com/clip" });
    expect(given).toHaveAttribute("rel", "noopener noreferrer nofollow ugc");
    expect(within(curated).getByRole("link", { name: "Tammy's Head" })).toHaveAttribute(
      "href",
      "https://bindingofisaacrebirth.wiki.gg/wiki/Tammy's_Head",
    );
    expect(within(curated).queryByText(/have changed since/)).toBeNull();

    const community = card("Three fast tears a shot.");
    expect(within(community).getByRole("region", { name: "The report" })).toHaveTextContent(/^A visitor said: Rated too high$/);
    expect(within(community).getByRole("link", { name: "Azazel" })).toBeInTheDocument();
    expect(within(community).queryByText(/Also reported/)).toBeNull();
    expect(within(community).queryByText(/synergies\.json/)).toBeNull();
  });

  it("says when the words have changed, and when the synergy has left the site", async () => {
    const changed: ReportRow = { ...REPORT, now: { ...NOW, rating: "A", description: "Corrected words." } };
    const gone: ReportRow = { ...COMMUNITY, now: null };
    server({ ...SIGNED_IN, "GET /api/admin/reports?status=new": list([changed, gone]) });
    await openReports();
    const edited = (await screen.findByText("Corrected words.")).closest("article")!;
    expect(edited).toHaveAttribute("data-rating", "A");
    expect(
      within(edited).getByText("The words have changed since. The visitor saw, rated S: Ten lasers in a ring."),
    ).toBeInTheDocument();
    const left = card("Three fast tears a shot.");
    expect(within(left).getByText(/It has left the site since/)).toBeInTheDocument();
    expect(within(left).queryByRole("button", { name: /Live tab/ })).toBeNull();
  });

  it("closes, reopens and deletes (deleting takes a second click), and keeps the tab's count right", async () => {
    let rows: ReportRow[] = [REPORT, COMMUNITY];
    const counts = () => ({
      new: rows.filter((r) => r.status === "new").length,
      fixed: rows.filter((r) => r.status === "fixed").length,
      kept: rows.filter((r) => r.status === "kept").length,
    });
    const set = (id: number) => (body: unknown): Answer => {
      rows = rows.map((r) => (r.id === id ? { ...r, status: (body as { status: ReportRow["status"] }).status } : r));
      return [200, rows.find((r) => r.id === id)];
    };
    const only = (status: string) => () => list(rows.filter((r) => r.status === status), counts());
    const calls = server({
      ...SIGNED_IN,
      "GET /api/admin/reports?status=new": only("new"),
      "GET /api/admin/reports?status=kept": only("kept"),
      "PATCH /api/admin/reports/3": set(3),
      "PATCH /api/admin/reports/4": set(4),
      "DELETE /api/admin/reports/3": () => {
        rows = rows.filter((r) => r.id !== 3);
        return [200, { deleted: 3 }];
      },
    });
    const user = await openReports();
    await screen.findByText("Ten lasers in a ring.");
    await user.click(within(card("Three fast tears a shot.")).getByRole("button", { name: "Fixed" }));
    await waitFor(() => expect(screen.queryByText("Three fast tears a shot.")).toBeNull());
    expect(reportsTab()).toHaveTextContent("Reports1");

    await user.click(within(card("Ten lasers in a ring.")).getByRole("button", { name: "Right as it is" }));
    expect(await screen.findByText("No reports are waiting.")).toBeInTheDocument();
    expect(reportsTab()).toHaveTextContent("Reports0");
    expect(within(reportTabs()).getByRole("button", { name: /^Fixed/ })).toHaveTextContent("Fixed1");

    await user.click(within(reportTabs()).getByRole("button", { name: /^Right as it is/ }));
    const kept = (await screen.findByText("Ten lasers in a ring.")).closest("article")!;
    expect(within(kept).queryByRole("button", { name: "Right as it is" })).toBeNull();
    await user.click(within(kept).getByRole("button", { name: "Back to new" }));
    expect(await screen.findByText("Nothing here.")).toBeInTheDocument();

    await user.click(within(reportTabs()).getByRole("button", { name: /^New/ }));
    const back = (await screen.findByText("Ten lasers in a ring.")).closest("article")!;
    await user.click(within(back).getByRole("button", { name: "Delete" }));
    expect(calls.some((c) => c.startsWith("DELETE"))).toBe(false);
    await user.click(within(back).getByRole("button", { name: "Really delete" }));
    expect(await screen.findByText("No reports are waiting.")).toBeInTheDocument();
    expect(calls.filter((c) => !c.startsWith("GET"))).toEqual([
      'PATCH /api/admin/reports/4 {"status":"fixed"}',
      'PATCH /api/admin/reports/3 {"status":"kept"}',
      'PATCH /api/admin/reports/3 {"status":"new"}',
      "DELETE /api/admin/reports/3",
    ]);
  });

  it("opens a Community synergy's card in the Live tab", async () => {
    server({
      ...SIGNED_IN,
      "GET /api/admin/reports?status=new": list([COMMUNITY]),
      "GET /api/admin/submissions?status=approved": inbox([{ ...LIVE, id: 8, description: "Another." }, LIVE], 1),
    });
    const user = await openReports();
    await user.click(await screen.findByRole("button", { name: "Open its card in the Live tab" }));
    const row = (await screen.findByText("The card in the Live tab.")).closest("li")!;
    await waitFor(() => expect(row).toHaveFocus());
    expect(within(inboxTabs()).getByRole("button", { name: /^Live/ })).toHaveAttribute("aria-pressed", "true");
    expect(reportsTab()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("navigation", { name: "Reports by status" })).toBeNull();
  });

  it("shows the server's reason when a change is refused, and the sign-in form when the session has ended", async () => {
    const waiting = "The same visitor has reported this one again since. That report is already in New.";
    let ended = false;
    server({
      ...SIGNED_IN,
      "GET /api/admin/reports?status=new": list([REPORT]),
      "PATCH /api/admin/reports/3": () =>
        ended
          ? [401, { detail: { code: "signed_out", message: "Sign in first." } }]
          : [409, { detail: { code: "already_waiting", message: waiting } }],
    });
    const user = await openReports();
    await user.click(await screen.findByRole("button", { name: "Fixed" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(waiting);
    expect(screen.getByText("Ten lasers in a ring.")).toBeInTheDocument();
    ended = true;
    await user.click(screen.getByRole("button", { name: "Fixed" }));
    expect(await screen.findByRole("form", { name: "Sign in" })).toBeInTheDocument();
  });

  it("never lets a slow answer for a tab left behind replace the one on screen", async () => {
    let slow: (answer: Answer) => void = () => {};
    server({
      ...SIGNED_IN,
      "GET /api/admin/reports?status=new": () => new Promise<Answer>((resolve) => (slow = resolve)),
      "GET /api/admin/reports?status=fixed": list([{ ...COMMUNITY, status: "fixed" }], { new: 1, fixed: 1, kept: 0 }),
    });
    const user = await openReports();
    await user.click(within(reportTabs()).getByRole("button", { name: /^Fixed/ }));
    await screen.findByText("Three fast tears a shot.");
    slow(list([REPORT], { new: 9, fixed: 0, kept: 0 }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByText("Ten lasers in a ring.")).toBeNull();
    expect(reportsTab()).toHaveTextContent("Reports1");
  });

  it("holds the other controls while a change is on its way", async () => {
    let finish: (answer: Answer) => void = () => {};
    const calls = server({
      ...SIGNED_IN,
      "GET /api/admin/reports?status=new": list([REPORT, COMMUNITY]),
      "PATCH /api/admin/reports/3": () => new Promise<Answer>((resolve) => (finish = resolve)),
    });
    const user = await openReports();
    await user.click(within((await screen.findByText("Ten lasers in a ring.")).closest("article")!).getByRole("button", { name: "Fixed" }));
    const other = within(card("Three fast tears a shot.")).getByRole("button", { name: "Fixed" });
    expect(other).toHaveAttribute("aria-disabled", "true");
    await user.click(other);
    finish([200, REPORT]);
    await waitFor(() => expect(other).toHaveAttribute("aria-disabled", "false"));
    expect(calls.filter((c) => c.startsWith("PATCH"))).toHaveLength(1);
  });
});
