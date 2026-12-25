import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Breadcrumb, PageHead, SearchField } from "../components/Browse";
import { Portrait, Sprite } from "../components/Sprite";
import { gameData } from "../engine/data";
import { birthrightRows, detailRows, type Details } from "../engine/details";
import { normalize } from "../engine/search";
import { useDetails } from "../hooks/useDetails";
import { usePage } from "../hooks/usePage";
import { fill, pageContent } from "../seo";

/**
 * The three list pages made of the game's own lines (dev plans/contracts/game-lines-and-lookups.md): the
 * locust Abyss makes of every item, the wisp Book of Virtues gets from every active item, and what
 * Birthright does for every character. The server's copy has the same rows (`_lookup` in server_copy.py),
 * and sends this page's part of details.json with it, so the rows are there at the first paint.
 */

const ABYSS = 706;
const BOOK_OF_VIRTUES = 584;

interface Row {
  key: string;
  href: string;
  name: string;
  lines: string[];
  art: ReactNode;
}

function itemRows(details: Details, part: "abyss" | "wisp"): Row[] {
  return detailRows(details, gameData, part).map(({ id, lines }) => {
    const item = gameData.itemById.get(id)!;
    return {
      key: String(id),
      href: `/items/${item.slug}`,
      name: item.name,
      lines,
      art: <Sprite kind="item" id={id} />,
    };
  });
}

function characterRows(details: Details): Row[] {
  return birthrightRows(details, gameData).map(({ slug, lines }) => ({
    key: slug,
    href: `/characters/${slug}`,
    name: gameData.characterBySlug.get(slug)!.name,
    lines,
    art: <Portrait slug={slug} size="sm" />,
  }));
}

interface LookupProps {
  /** The list this page sits under: Items or Characters. */
  crumb: { to: string; label: string };
  /** The item the page is about, which its lede links. */
  about: number | undefined;
  /** What a row is, for the count: "items" or "characters". */
  noun: string;
  rows: (details: Details) => Row[];
}

function Lookup({ crumb, about, noun, rows }: LookupProps) {
  const page = usePage();
  const details = useDetails();
  const [query, setQuery] = useState("");
  const all = useMemo(() => (details ? rows(details) : []), [details, rows]);
  const shown = useMemo(() => {
    const q = normalize(query);
    return q ? all.filter((row) => normalize(`${row.name} ${row.lines.join(" ")}`).includes(q)) : all;
  }, [all, query]);
  const item = about === undefined ? undefined : gameData.itemById.get(about);
  const words = pageContent.details;

  return (
    <div className="page">
      <Breadcrumb to={crumb.to} label={crumb.label} current={page.h1} />
      <PageHead title={page.h1} lede={page.lede}>
        {item && (
          <p>
            <Link className="text-link" to={`/items/${item.slug}`}>
              {fill(pageContent.copy.lookupMore, { name: item.name })}
            </Link>
          </p>
        )}
        {details && <p className="entity__note">{fill(words.source, { version: details.version })}</p>}
      </PageHead>
      <div className="filters">
        <SearchField
          label={`Search ${page.h1}`}
          placeholder="Filter by name or by what it says…"
          value={query}
          onChange={setQuery}
        />
      </div>
      {details && (
        <p className="count" role="status">
          {shown.length === all.length ? `${all.length} ${noun}` : `${shown.length} of ${all.length} ${noun}`}
        </p>
      )}
      {details && shown.length === 0 ? (
        <p className="empty-note">Nothing here matches that. Clear the box to see them all.</p>
      ) : (
        <ul className="lookup" role="list" aria-label={page.h1} aria-busy={!details}>
          {shown.map((row) => (
            <li key={row.key} className="lookup__row">
              {row.art}
              <div className="lookup__text">
                <Link className="name-link" to={row.href}>
                  {row.name}
                </Link>
                <ul className="game-lines" role="list">
                  {row.lines.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const ITEMS = { to: "/items", label: "Items" };
const CHARACTERS = { to: "/characters", label: "Characters" };
const abyssRows = (details: Details) => itemRows(details, "abyss");
const wispRows = (details: Details) => itemRows(details, "wisp");
const BIRTHRIGHT = gameData.items.find((item) => item.name === "Birthright")?.id;

export function AbyssLocustsPage() {
  return <Lookup crumb={ITEMS} about={ABYSS} noun="items" rows={abyssRows} />;
}

export function VirtuesWispsPage() {
  return <Lookup crumb={ITEMS} about={BOOK_OF_VIRTUES} noun="items" rows={wispRows} />;
}

export function BirthrightPage() {
  return <Lookup crumb={CHARACTERS} about={BIRTHRIGHT} noun="characters" rows={characterRows} />;
}
