import type { ReactNode } from "react";
import { Link } from "react-router";
import { birthrightLines, detailFor } from "../engine/details";
import { gameData } from "../engine/data";
import { useDetails } from "../hooks/useDetails";
import { fill, pageContent } from "../seo";

const ABYSS = 706;
const BOOK_OF_VIRTUES = 584;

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

/** "Abyss locust", linked to Abyss's own page, unless this is that page. */
function ItemLabel({ label, item, own }: { label: string; item: number; own: number }) {
  const target = gameData.itemById.get(item);
  if (!target || item === own) return <>{label}</>;
  return (
    <Link className="text-link" to={`/items/${target.slug}`}>
      {label}
    </Link>
  );
}

/**
 * "What the game says": the description lines Repentance+ itself shows for an item or trinket, the lines
 * that need another item, a character or a golden trinket, and its Abyss locust and Book of Virtues wisp
 * (dev plans/contracts/game-descriptions.md). Nothing until the details have loaded, and nothing for a
 * pickup the game describes with no line. The server's copy has the same lines (`_game_words`).
 */
export function GameWords({ kind, id }: { kind: "item" | "trinket"; id: number }) {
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
            <Row label={<ItemLabel label={words.abyss} item={ABYSS} own={id} />} lines={detail.abyss} />
          )}
          {detail.wisp && (
            <Row label={<ItemLabel label={words.wisp} item={BOOK_OF_VIRTUES} own={id} />} lines={detail.wisp} />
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
  const birthright = gameData.items.find((item) => item.name === "Birthright");
  if (lines.length === 0) return null;
  const label = pageContent.details.birthright;
  return (
    <div className="facts__row facts__row--wide">
      <dt className="facts__label">
        {birthright ? (
          <Link className="text-link" to={`/items/${birthright.slug}`}>
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="facts__value">
        <Lines lines={lines} />
      </dd>
    </div>
  );
}
