import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { Tag } from "../components/Badges";
import { Breadcrumb, FactRow, LinkList, PageHead, SearchField } from "../components/Browse";
import { GameWords } from "../components/GameWords";
import { filterRows, LookupCount, LookupList, LookupNothing, type LookupRow } from "../components/LookupList";
import { PocketArt } from "../components/Sprite";
import { UnlockToggle } from "../components/Unlocks";
import { cardGroups, pocketRelated, worksWith } from "../engine/browse";
import { gameData } from "../engine/data";
import { detailFor, type Details } from "../engine/details";
import { unlockLine } from "../engine/summary";
import type { Card, Pill } from "../engine/types";
import { useDetails } from "../hooks/useDetails";
import { usePage } from "../hooks/usePage";
import { fill, pageContent } from "../seo";
import { NotFoundPage } from "./NotFoundPage";

/**
 * The cards, runes and soul stones, and the pills: a list of each, and a page for every one (dev
 * plans/contracts/cards-runes-pills-pages.md). The names come with the app; the game's lines arrive with
 * details.json, or with the page itself when the server sent it. The server's copy says the same
 * (`_pocket_list` and `_pocket_item` in server_copy.py).
 */

type Kind = "card" | "pill";

const artOf = (record: Card | Pill) => ("type" in record ? record.type : "pill");

function toRows(kind: Kind, records: readonly (Card | Pill)[], details: Details | null): LookupRow[] {
  return records.map((record) => ({
    key: String(record.id),
    href: `/${kind}s/${record.slug}`,
    name: record.name,
    lines: (details && detailFor(details, kind, record.id)?.lines) ?? [],
    art: <PocketArt type={artOf(record)} />,
  }));
}

/** A list page: its rows in one list, or in sections with a heading each. */
interface ListProps {
  kind: Kind;
  noun: string;
  groups: readonly { heading?: string; records: readonly (Card | Pill)[] }[];
}

function PocketList({ kind, noun, groups }: ListProps) {
  const page = usePage();
  const details = useDetails();
  const [query, setQuery] = useState("");
  const all = useMemo(
    () => groups.map(({ heading, records }) => ({ heading, rows: toRows(kind, records, details) })),
    [kind, groups, details],
  );
  const shown = useMemo(
    () => all.map(({ heading, rows }) => ({ heading, rows: filterRows(rows, query) })).filter((g) => g.rows.length > 0),
    [all, query],
  );
  const size = (list: readonly { rows: readonly LookupRow[] }[]) => list.reduce((sum, { rows }) => sum + rows.length, 0);
  const busy = !details;

  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede}>
        {details && (
          <p className="entity__note">{fill(pageContent.details.source, { version: details.version })}</p>
        )}
      </PageHead>
      <div className="filters">
        <SearchField
          label={`Search ${page.h1}`}
          placeholder="Filter by name or by what it says…"
          value={query}
          onChange={setQuery}
        />
      </div>
      <LookupCount shown={size(shown)} all={size(all)} noun={noun} />
      {shown.length === 0 && <LookupNothing />}
      {shown.map(({ heading, rows }) =>
        heading ? (
          <section key={heading} className="results__section">
            <h2 className="results__title">{heading}</h2>
            <LookupList label={heading} rows={rows} busy={busy} />
          </section>
        ) : (
          <LookupList key={kind} label={page.h1} rows={rows} busy={busy} />
        ),
      )}
    </div>
  );
}

const CARD_GROUPS = cardGroups(gameData).map(({ type, cards }) => ({
  heading: pageContent.cardTypes[type].many,
  records: cards,
}));
const PILL_GROUPS = [{ records: gameData.pills }];

export function CardsPage() {
  return <PocketList kind="card" noun="cards and runes" groups={CARD_GROUPS} />;
}

export function PillsPage() {
  return <PocketList kind="pill" noun="pills" groups={PILL_GROUPS} />;
}

/** "More tarot cards": the ones around it, each linking back. */
function MoreLikeIt({ kind, record }: { kind: Kind; record: Card | Pill }) {
  const { copy, cardTypes } = pageContent;
  const title =
    "type" in record ? fill(copy.relatedCards, { type: cardTypes[record.type].many.toLowerCase() }) : copy.relatedPills;
  return (
    <section className="results__section" aria-labelledby="related">
      <h2 id="related" className="results__title">
        {title}
      </h2>
      <ul className="tile-grid" role="list">
        {pocketRelated(kind, record, gameData).map((other) => (
          <li key={other.id}>
            <Link className="tile" to={`/${kind}s/${other.slug}`}>
              <PocketArt type={artOf(other)} scale={2} />
              <span className="tile__name">{other.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PocketPage({ kind, records }: { kind: Kind; records: readonly (Card | Pill)[] }) {
  const { slug = "" } = useParams();
  const record = records.find((r) => r.slug === slug);
  if (!record) return <NotFoundPage what={kind} />;

  const { copy, facts, cardTypes } = pageContent;
  const works = worksWith(record, gameData).map((other) => ({
    to: `/${other.kind}s/${other.record.slug}`,
    label: other.record.name,
  }));
  const unlock =
    record.unlock === undefined ? undefined : unlockLine(record.unlock, gameData.achievementById, facts);
  const type = "type" in record ? cardTypes[record.type].one : undefined;

  return (
    <div className="page">
      <Breadcrumb to={`/${kind}s`} label={copy[`${kind}sLink`]} current={record.name} />
      <section className="entity">
        <div className="entity__art">
          <PocketArt type={artOf(record)} scale={4} />
        </div>
        <div className="entity__body">
          <h1 className="page-head__title">{record.name}</h1>
          {kind === "pill" && (
            <div className="entity__meta">
              <Tag>Pill</Tag>
            </div>
          )}
          {(type || record.quote || unlock || works.length > 0) && (
            <dl className="facts">
              {type && <FactRow label={facts.cardType}>{type}</FactRow>}
              {record.quote && <FactRow label={facts.quote}>{fill(facts.quoted, { quote: record.quote })}</FactRow>}
              {unlock && <FactRow label={unlock.label}>{unlock.value}</FactRow>}
              {works.length > 0 && (
                <FactRow label={facts.worksWith}>
                  <LinkList links={works} />
                </FactRow>
              )}
            </dl>
          )}
          <UnlockToggle unlock={record.unlock} />
        </div>
      </section>
      <GameWords kind={kind} id={record.id} />
      <MoreLikeIt kind={kind} record={record} />
    </div>
  );
}

export function CardPage() {
  return <PocketPage kind="card" records={gameData.cards} />;
}

export function PillPage() {
  return <PocketPage kind="pill" records={gameData.pills} />;
}
