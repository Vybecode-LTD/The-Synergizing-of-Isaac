import type { ReactNode } from "react";
import { Link } from "react-router";
import { birthrightLines, type DetailKind, detailFor } from "../engine/details";
import { useDetails } from "../hooks/useDetails";
import { LOOKUPS, fill, pageContent } from "../seo";

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="game-words__lines" role="list">
      {lines.map((line, index) => (
        <li key={index}>{line}</li>
      ))}
    </ul>
  );
}

function Row({ label, lines }: { label: ReactNode; lines: readonly string[] }) {
  return (
    <div className="facts__row">
      <dt className="facts__label">{label}</dt>
      <dd className="facts__value">
        <Lines lines={lines} />
      </dd>
    </div>
  );
}

/** "Abyss locust", linked to the page that lists every item's (dev plans/contracts/game-lines-and-lookups.md). */
function ListLabel({ label, to }: { label: string; to: string }) {
  return (
    <Link className="text-link" to={to}>
      {label}
    </Link>
  );
}

/**
 * "What the game says": the description lines Repentance+ itself shows for an item, trinket, card or pill, the
 * lines that need another item, a character, a golden trinket or a horse pill, and an item's Abyss locust and
 * Book of Virtues wisp (dev plans/contracts/game-descriptions.md). Nothing until the details have loaded, and
 * nothing for a pickup the game describes with no line. The server's copy has the same lines (`_game_words`).
 */
export function GameWords({ kind, id }: { kind: DetailKind; id: number }) {
  const details = useDetails();
  const detail = details ? detailFor(details, kind, id) : undefined;
  if (!details || !detail) return null;
  const words = pageContent.details;
  const hasRows = Boolean(detail.notes?.length || detail.abyss || detail.wisp);

  return (
    <section className="results__section game-words" aria-labelledby="game-words">
      <h2 id="game-words" className="results__title">
        {words.heading}
      </h2>
      {detail.lines && <Lines lines={detail.lines} />}
      {hasRows && (
        <dl className="facts">
          {detail.notes?.map((note) => (
            <Row key={note.label} label={note.label} lines={note.lines} />
          ))}
          {detail.abyss && (
            <Row label={<ListLabel label={words.abyss} to={LOOKUPS.abyssLocusts} />} lines={detail.abyss} />
          )}
          {detail.wisp && (
            <Row label={<ListLabel label={words.wisp} to={LOOKUPS.virtuesWisps} />} lines={detail.wisp} />
          )}
        </dl>
      )}
      <p className="entity__note">{fill(words.source, { version: details.version })}</p>
    </section>
  );
}

/** What Birthright does for a character, as a row of the character page's facts. Nothing until loaded. */
export function BirthrightRow({ slug }: { slug: string }) {
  const details = useDetails();
  const lines = details ? birthrightLines(details, slug) : [];
  if (lines.length === 0) return null;
  return (
    <div className="facts__row facts__row--wide">
      <dt className="facts__label">
        <ListLabel label={pageContent.details.birthright} to={LOOKUPS.birthright} />
      </dt>
      <dd className="facts__value">
        <Lines lines={lines} />
      </dd>
    </div>
  );
}
