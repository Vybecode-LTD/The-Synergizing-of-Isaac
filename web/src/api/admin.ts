import type { Rating } from "../engine/types";
import { deleteJson, getJson, patchJson, postJson } from "./http";
import type { Reason } from "./reports";

/** The owner's inbox (api/app/admin.py). Every call rides on the HttpOnly session cookie. */

export const STATUSES = ["new", "approved", "rejected", "added"] as const;
export type Status = (typeof STATUSES)[number];

export interface AdminSession {
  configured: boolean;
  signedIn: boolean;
  username: string | null;
}

export interface Submission {
  id: number;
  createdAt: string;
  origin: "visitor" | "ai";
  itemIds: number[];
  trinketIds: number[];
  characterSlugs: string[];
  rating: Rating;
  description: string;
  sourceUrl: string | null;
  status: Status;
  note: string | null;
  reviewedAt: string | null;
  /** How many other rows are for the same combination. */
  alsoSent: number;
  /** Curated entries with the same pickups. */
  onList: string[];
  /** The last wiki check, or null (api/app/wiki.py). Advice: the row's own words stay until the owner saves. */
  check: WikiCheck | null;
}

export type Verdict = "on_wiki" | "from_effects" | "repentance_plus_only" | "none";

export interface WikiCheck {
  checkedAt: string;
  verdict: Verdict;
  rating: Rating;
  description: string;
  why: string;
  /** The wiki pages read, at the revision read. */
  pages: { title: string; revision: number }[];
  /** Lines the verdict rests on; `found` is false when the server couldn't find the line on the page. */
  quotes: { page: string; text: string; found: boolean }[];
}

export const WIKI = "https://bindingofisaacrebirth.wiki.gg";
/** A link to the exact revision the check read. */
export const pageAt = (title: string, revision: number) =>
  `${WIKI}/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}?oldid=${revision}`;

export interface Inbox {
  submissions: Submission[];
  counts: Record<Status, number>;
  /** How many reports are new, for the Reports tab. */
  reports: number;
}

export const REPORT_STATUSES = ["new", "fixed", "kept"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** A visitor's "This looks wrong" (api/app/reports.py). */
export interface ReportRow {
  id: number;
  createdAt: string;
  /** The synergy's id when it was reported. */
  synergyId: string;
  itemIds: number[];
  trinketIds: number[];
  characterSlugs: string[];
  reason: Reason;
  details: string | null;
  sourceUrl: string | null;
  status: ReportStatus;
  closedAt: string | null;
  /** How many other reports are for the same combination. */
  alsoReported: number;
  /** What the site said when it was reported. */
  reported: { rating: Rating; description: string };
  /** What the site says about the combination now, or null once it has left the list. */
  now: { id: string; rating: Rating; description: string } | null;
}

export interface ReportList {
  reports: ReportRow[];
  counts: Record<ReportStatus, number>;
}

export interface Export {
  entries: unknown[];
  submissions: { id: number; entry: string; origin: string; sourceUrl: string | null }[];
}

export type Review = Partial<Pick<Submission, "status" | "rating" | "description" | "note">>;

/** The newest run of the weekly backup and fold (api/app/fold.py). */
export interface FoldRun {
  state: "queued" | "running" | "passed" | "failed" | "cancelled" | "other";
  trigger: "schedule" | "manual" | "other";
  startedAt: string;
  /** Always a github.com address, or null. */
  url: string | null;
}

export type FoldProblem = "token_refused" | "github_unreachable";

export interface Fold {
  /** False until GITHUB_FOLD_TOKEN is set on the server. */
  configured: boolean;
  /** Live Community synergies with a wiki check: what a run would fold. */
  checked: number;
  run: FoldRun | null;
  problem: FoldProblem | null;
}

export const getSession = () => getJson("/api/admin/session") as Promise<AdminSession>;
export const signIn = (username: string, password: string) =>
  postJson("/api/admin/login", { username, password }) as Promise<AdminSession>;
export const signOut = () => postJson("/api/admin/logout", {}) as Promise<AdminSession>;
export const getInbox = (status: Status | "all") =>
  getJson(`/api/admin/submissions?status=${encodeURIComponent(status)}`) as Promise<Inbox>;
export const review = (id: number, changes: Review) =>
  patchJson(`/api/admin/submissions/${id}`, changes) as Promise<Submission>;
export const removeSubmission = (id: number) => deleteJson(`/api/admin/submissions/${id}`);
export const getReports = (status: ReportStatus | "all") =>
  getJson(`/api/admin/reports?status=${encodeURIComponent(status)}`) as Promise<ReportList>;
export const closeReport = (id: number, status: ReportStatus) =>
  patchJson(`/api/admin/reports/${id}`, { status }) as Promise<ReportRow>;
export const removeReport = (id: number) => deleteJson(`/api/admin/reports/${id}`);
export const getExport = () => getJson("/api/admin/export") as Promise<Export>;
export const checkSubmission = (id: number) =>
  postJson(`/api/admin/submissions/${id}/check`, {}) as Promise<Submission>;
export const getFold = () => getJson("/api/admin/fold") as Promise<Fold>;
/** Starts the weekly workflow on main. Sends no body: the server fixes the workflow, the branch and the token. */
export const startFold = () => postJson("/api/admin/fold", undefined) as Promise<{ started: true }>;
