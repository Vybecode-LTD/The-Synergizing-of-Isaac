import { Link, useParams } from "react-router";
import { Lines, PickupTiles, Sources } from "../components/Advice";
import { Tag } from "../components/Badges";
import { Breadcrumb, Entity, FactRow, PageHead, TilePreview } from "../components/Browse";
import { Icon } from "../components/Icon";
import { Section } from "../components/Section";
import { Portrait, Sprite } from "../components/Sprite";
import { gameData } from "../engine/data";
import { GUIDE_SECTIONS, type GuideTable } from "../engine/guides";
import { strategyPickups } from "../engine/strategies";
import type { GuideEntry, GuideSection } from "../engine/types";
import { useGuides } from "../hooks/useGuides";
import { usePage } from "../hooks/usePage";
import { describePage, fill, pageContent } from "../seo";
import { NotFoundPage } from "./NotFoundPage";

/**
 * The guides to the rooms, the bosses and the challenges (dev plans/contracts/guides.md): a list each, and a page
 * for everything on it. One renderer for the three; what differs is in `guideWords`. The server's copy says the
 * same (`_guide_hub` and `_guide` in server_copy.py).
 */

const words = pageContent.guideWords;

const ONE = { rooms: "room", bosses: "boss", challenges: "challenge" } as const;

/** What a guide is about, in one picture: a room's pickup, a boss's health, who a challenge is played as. */
function GuideArt({ entry, size }: { entry: GuideEntry; size: "tile" | "page" }) {
  const [pickup] = strategyPickups(
    { items: entry.item ? [entry.item] : [], trinkets: entry.trinket ? [entry.trinket] : [] },
    gameData,
  );
  if (pickup) {
    return <Sprite kind={pickup.list === "items" ? "item" : "trinket"} id={pickup.record.id} scale={size === "page" ? 4 : 2} />;
  }
  if (entry.character) return <Portrait slug={entry.character} size={size === "page" ? "lg" : "md"} />;
  return (
    <span className="guide-health" data-size={size} aria-hidden="true">
      {entry.health ? <span className="guide-health__number">{entry.health}</span> : <Icon name="skull" />}
      {entry.health && <span className="guide-health__word">{words.health}</span>}
    </span>
  );
}

/** The three guides, as the strategies' page offers them. */
export function GuideLinks() {
  return (
    <Section id="guides" title={words.more} lede={words.moreLede}>
      <ul className="tile-grid" data-row="three" role="list">
        {GUIDE_SECTIONS.map((section) => (
          <li key={section}>
            <Link className="tile" to={`/${section}`}>
              <TilePreview
                pickups={strategyPickups({ items: words[section].art }, gameData).map(({ record }) => ({
                  kind: "item",
                  id: record.id,
                }))}
              />
              <span className="tile__name">{words[section].link}</span>
              <span className="tile__note">{words[section].about}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function GuideListPage({ section }: { section: GuideSection }) {
  const page = usePage();
  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      {Object.entries<string>(words[section].groups).map(([group, title]) => (
        <Section key={group} id={group} title={title}>
          <ul className="tile-grid" data-row="notes" role="list">
            {gameData.guides[section]
              .filter((entry) => entry.group === group)
              .map((entry) => (
                <li key={entry.slug}>
                  <Link className="tile" to={`/${section}/${entry.slug}`}>
                    <GuideArt entry={entry} size="tile" />
                    <span className="tile__name">
                      {entry.number && <span className="guide-number">{entry.number}. </span>}
                      {entry.name}
                    </span>
                    <span className="tile__note">{entry.note}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </Section>
      ))}
    </div>
  );
}

export function Table({ table }: { table: GuideTable }) {
  return (
    <table className="guide-table">
      <thead>
        <tr>
          {table.head.map((cell) => (
            <th key={cell} className="guide-table__cell" scope="col">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, n) => (
          <tr key={row[0]}>
            {row.map((cell, index) => (
              <td
                key={table.head[index]}
                className="guide-table__cell"
                data-part={index === 0 ? "name" : undefined}
                data-last={n === table.rows.length - 1 || undefined}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Pages to go on to, by name. */
export function Chips({ links }: { links: readonly { to: string; label: string }[] }) {
  return (
    <ul className="guide-chips" role="list">
      {links.map(({ to, label }) => (
        <li key={to}>
          <Link className="guide-chip" to={to}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function OneGuide({ section, entry }: { section: GuideSection; entry: GuideEntry }) {
  const page = usePage();
  const { value, failed } = useGuides();
  const guide = value?.[section][entry.slug];
  const own = words[section];
  const group = (own.groups as Record<string, string>)[entry.group]!;
  const character = entry.character ? gameData.characterBySlug.get(entry.character) : undefined;
  const won = entry.unlock ? gameData.achievementById.get(entry.unlock) : undefined;
  const others = gameData.guides[section].filter((g) => g.group === entry.group && g.slug !== entry.slug);

  return (
    <div className="page">
      <div className="page__group">
        <Breadcrumb to={`/${section}`} label={own.link} current={page.h1} />
        <Entity
          art={<GuideArt entry={entry} size="page" />}
          name={page.h1}
          meta={<Tag>{entry.number ? fill(words.number, { number: entry.number }) : group}</Tag>}
        >
          {guide && <p className="entity__effect">{guide.short}</p>}
          <dl className="facts">
            {character && (
              <FactRow label={words.playAs}>
                <Link className="text-link" to={`/characters/${character.slug}`}>
                  {character.name}
                </Link>
              </FactRow>
            )}
            {entry.health && <FactRow label={words.health}>{entry.health}</FactRow>}
            {guide?.facts?.map(([label, fact]) => (
              <FactRow key={label} label={label}>
                {fact}
              </FactRow>
            ))}
            {won && (
              <FactRow label={words.unlocks}>
                <Link className="text-link" to={`/unlocks#achievement-${won.id}`}>
                  {won.name}
                </Link>
              </FactRow>
            )}
          </dl>
        </Entity>
      </div>

      {!guide && (
        <p className="empty-note" role="status">
          {failed ? words.failed : words.loading}
        </p>
      )}
      {guide?.start && (
        <Section id="start" title={words.start}>
          <PickupTiles named={guide.start} />
        </Section>
      )}
      {guide &&
        Object.entries<string>(own.parts).map(
          ([part, title]) =>
            guide.parts[part] && (
              <Section key={part} id={part} title={title} split>
                <Lines lines={guide.parts[part]} size="lead" />
              </Section>
            ),
        )}
      {guide?.table && (
        <Section id="table" title={guide.table.title}>
          <Table table={guide.table} />
        </Section>
      )}
      {guide && strategyPickups(guide, gameData).length > 0 && (
        <Section id="helps" title={words.helps}>
          <PickupTiles named={guide} />
        </Section>
      )}
      {guide?.avoid && (
        <Section id="avoid" title={own.avoid}>
          <PickupTiles named={{ items: guide.avoid }} />
        </Section>
      )}
      {guide?.see && (
        <Section id="see" title={words.see}>
          <Chips links={guide.see.map((to) => ({ to, label: describePage(to).h1 }))} />
        </Section>
      )}
      {others.length > 0 && (
        <Section id="also" title={fill(words.alsoIn, { group })}>
          <Chips links={others.map((g) => ({ to: `/${section}/${g.slug}`, label: g.name }))} />
          {guide && <Sources sources={guide.sources} />}
        </Section>
      )}
    </div>
  );
}

export function GuidePage({ section }: { section: GuideSection }) {
  const { slug = "" } = useParams();
  const entry = gameData.guides[section].find((g) => g.slug === slug);
  if (!entry) return <NotFoundPage what={ONE[section]} />;
  return <OneGuide section={section} entry={entry} />;
}
