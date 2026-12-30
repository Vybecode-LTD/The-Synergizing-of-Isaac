import type { ReactNode } from "react";
import { Link } from "react-router";
import { gameData } from "../engine/data";
import { birthrightLines, type DetailKind, detailFor } from "../engine/details";
import { notePicture } from "../engine/note-picture";
import { useDetails } from "../hooks/useDetails";
import { LOOKUPS, fill, pageContent } from "../seo";
import { Icon } from "./Icon";
import { Section } from "./Section";
import { OwnArt, Portrait, Sprite } from "./Sprite";

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="game-words__lines" role="list">
      {lines.map((line, index) => (
        <li key={index}>{line}</li>
      ))}
    </ul>
  );
}

interface NoteProps {
  label: ReactNode;
  /** Drawn on gold: the line needs a golden trinket. */
  golden?: boolean;
  picture: ReactNode;
  lines: readonly string[];
}

/** A line that needs something, as a card: its picture at the left, what it needs, and what happens. */
function Note({ label, golden = false, picture, lines }: NoteProps) {
  return (
    <div className="game-note">
      <dt className="game-note__label">
        <span className="game-note__picture" data-golden={golden || undefined}>
          {picture}
        </span>
        {label}
      </dt>
      <dd className="game-note__lines">
        <Lines lines={lines} />
      </dd>
    </div>
  );
}

/** A condition's own picture: who or what it names (dev plans/contracts/layout-polish.md). */
function ConditionNote({ kind, id, label, lines }: { kind: DetailKind; id: number; label: string; lines: string[] }) {
  const found = notePicture(label, { kind, id }, gameData);
  const golden = found !== undefined && "golden" in found && found.golden;
  let picture: ReactNode = <Icon name="spark" />;
  if (found?.kind === "character") picture = <Portrait slug={found.slug} size="sm" />;
  else if (found?.kind === "pill") picture = <OwnArt of="pills" name={found.slug} />;
  else if (found?.kind === "own") picture = <OwnArt of="pictures" name={found.picture} />;
  else if (found) picture = <Sprite kind={found.kind} id={found.id} />;
  return <Note label={label} golden={golden} picture={picture} lines={lines} />;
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
    <Section id="game-words" title={words.heading}>
      <div className="game-panel">
        {detail.lines && <Lines lines={detail.lines} />}
        {hasRows && (
          <dl className="game-notes">
            {detail.notes?.map((note) => (
              <ConditionNote key={note.label} kind={kind} id={id} label={note.label} lines={note.lines} />
            ))}
            {detail.abyss && (
              <Note
                label={<ListLabel label={words.abyss} to={LOOKUPS.abyssLocusts} />}
                picture={<OwnArt of="pictures" name="locust" />}
                lines={detail.abyss}
              />
            )}
            {detail.wisp && (
              <Note
                label={<ListLabel label={words.wisp} to={LOOKUPS.virtuesWisps} />}
                picture={<OwnArt of="pictures" name="wisp" />}
                lines={detail.wisp}
              />
            )}
          </dl>
        )}
        <p className="game-panel__source">{fill(words.source, { version: details.version })}</p>
      </div>
    </Section>
  );
}

/** What Birthright does for a character, as a row of the character page's facts. Nothing until loaded. */
export function BirthrightRow({ slug }: { slug: string }) {
  const details = useDetails();
  const lines = details ? birthrightLines(details, slug) : [];
  if (lines.length === 0) return null;
  return (
    <div className="facts__row">
      <dt className="facts__label">
        <ListLabel label={pageContent.details.birthright} to={LOOKUPS.birthright} />
      </dt>
      <dd className="facts__value">
        <Lines lines={lines} />
      </dd>
    </div>
  );
}
