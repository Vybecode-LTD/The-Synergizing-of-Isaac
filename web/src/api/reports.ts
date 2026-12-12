import { postJson } from "./http";

/** "This looks wrong" on a synergy the site shows (POST /api/reports, api/app/reports.py). */

/** Why it looks wrong. The ids are the server's; the words are what the visitor and the owner both read. */
export const REASONS = [
  { id: "no_effect", label: "It doesn’t do this" },
  { id: "repentance_plus", label: "It’s different in Repentance+" },
  { id: "too_high", label: "Rated too high" },
  { id: "too_low", label: "Rated too low" },
  { id: "other", label: "Something else" },
] as const;

export type Reason = (typeof REASONS)[number]["id"];

export const MAX_DETAILS = 600;

export interface ReportBody {
  /** The synergy's id. The server reads its pieces, rating and words from its own list. */
  synergyId: string;
  reason: Reason;
  details: string;
  sourceUrl?: string | null;
  /** The form's honeypot: a person never sees it, so it is always empty from one. */
  website?: string;
}

export async function sendReport(body: ReportBody): Promise<void> {
  await postJson("/api/reports", { ...body, website: body.website ?? "" });
}
