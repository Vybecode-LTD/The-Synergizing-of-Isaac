import type { ReactNode } from "react";
import { Link } from "react-router";
import { normalize } from "../engine/search";

/** One row of a list page made of the game's own lines: a picture, a linked name, and the lines. */
export interface LookupRow {
  key: string;
  href: string;
  name: string;
  /** None until they have loaded. */
  lines: readonly string[];
  art: ReactNode;
}

/** The rows whose name or lines have what the box says; all of them when it is empty. */
export function filterRows(rows: LookupRow[], query: string): LookupRow[] {
  const q = normalize(query);
  return q ? rows.filter((row) => normalize(`${row.name} ${row.lines.join(" ")}`).includes(q)) : rows;
}

/** "97 cards and runes", or "3 of 97 cards and runes" while the box narrows them. */
export function LookupCount({ shown, all, noun }: { shown: number; all: number; noun: string }) {
  return (
    <p className="count" role="status">
      {shown === all ? `${all} ${noun}` : `${shown} of ${all} ${noun}`}
    </p>
  );
}

export function LookupNothing() {
  return <p className="empty-note">Nothing here matches that. Clear the box to see them all.</p>;
}

/** `busy` while the lines are still to come. */
export function LookupList({ label, rows, busy }: { label: string; rows: readonly LookupRow[]; busy: boolean }) {
  return (
    <ul className="lookup" role="list" aria-label={label} aria-busy={busy}>
      {rows.map((row) => (
        <li key={row.key} className="lookup__row">
          {row.art}
          <div className="lookup__text">
            <Link className="name-link" to={row.href}>
              {row.name}
            </Link>
            {row.lines.length > 0 && (
              <ul className="game-lines" role="list">
                {row.lines.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
