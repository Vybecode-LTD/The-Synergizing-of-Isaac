import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import { Tag } from "../components/Badges";
import { Breadcrumb, Entity, FactRow, PageHead, TilePreview } from "../components/Browse";
import { BuildAs } from "../components/BuildAs";
import { CharacterGrid } from "../components/CharacterGrid";
import { Icon } from "../components/Icon";
import { Section } from "../components/Section";
import { PocketArt, Portrait, Sprite } from "../components/Sprite";
import { wikiPageUrl } from "../engine/browse";
import { gameData } from "../engine/data";
import {
  type CharacterNotes,
  characterStrategy,
  type NamedPickups,
  pathRewards,
  type StrategyPickup,
  strategyPickups,
  type StrategySource,
} from "../engine/strategies";
import type { Character, RunPath } from "../engine/types";
import { usePage } from "../hooks/usePage";
import { useStrategies } from "../hooks/useStrategies";
import { fill, joinNames, pageContent, siteValues } from "../seo";
import { NotFoundPage } from "./NotFoundPage";

/**
 * How to beat every path with every character (dev plans/contracts/strategies.md): a list, a page for each
 * character and a page for each path. The names come with the app; the advice arrives with strategies.json, or
 * with the page itself when the server sent it. The server's copy says the same (`_character_strategy` and
 * `_path_strategy` in server_copy.py).
 */

const words = pageContent.strategyWords;
const BASE = gameData.characters.filter((c) => !c.tainted);
const TAINTED = gameData.characters.filter((c) => c.tainted);

/** The pickups that stand for a path: its picture wherever it is listed. */
function pathArt(path: RunPath): { kind: "item" | "trinket"; id: number }[] {
  return strategyPickups(path, gameData).map(({ list, record }) => ({
    kind: list === "items" ? "item" : "trinket",
    id: record.id,
  }));
}

function PickupArt({ pickup, scale = 1 }: { pickup: StrategyPickup; scale?: 1 | 2 }) {
  switch (pickup.list) {
    case "items":
      return <Sprite kind="item" id={pickup.record.id} scale={scale} />;
    case "trinkets":
      return <Sprite kind="trinket" id={pickup.record.id} scale={scale} />;
    case "cards":
      return <PocketArt type={pickup.record.type} scale={scale} />;
    case "pills":
      return <PocketArt type="pill" scale={scale} />;
  }
}

/** "Look for": the pickups an approach names, each a picture and a link. Nothing where it names none. */
function LookFor({ named }: { named: NamedPickups }) {
  const pickups = strategyPickups(named, gameData);
  if (pickups.length === 0) return null;
  return (
    <div className="strategy-card__pickups">
      <p className="eyebrow">{words.lookFor}</p>
      <ul className="inline-items" role="list" aria-label={words.lookFor}>
        {pickups.map((pickup) => (
          <li key={`${pickup.list}-${pickup.record.id}`}>
            <Link className="inline-item" to={`/${pickup.list}/${pickup.record.slug}`}>
              <PickupArt pickup={pickup} />
              <span>{pickup.record.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What helps on a path, or what to leave alone, each a tile as on every other list of pickups. */
function PickupTiles({ named }: { named: NamedPickups }) {
  return (
    <ul className="tile-grid" role="list">
      {strategyPickups(named, gameData).map((pickup) => (
        <li key={`${pickup.list}-${pickup.record.id}`}>
          <Link className="tile" to={`/${pickup.list}/${pickup.record.slug}`}>
            <PickupArt pickup={pickup} scale={2} />
            <span className="tile__name">{pickup.record.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Lines({ lines, size }: { lines: readonly string[]; size?: "lead" }) {
  return (
    <ul className="strategy-lines" data-size={size}>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

interface NoteProps {
  art: ReactNode;
  to: string;
  name: string;
  character: Character;
  path: RunPath;
  notes: CharacterNotes | undefined;
}

/**
 * One character on one path: what to do, whether it suits them, and what it unlocks. A character's page lists
 * these by path, and a path's page by character.
 */
function StrategyNote({ art, to, name, character, path, notes }: NoteProps) {
  const rewards = pathRewards(character, path, gameData);
  return (
    <li className="strategy-note">
      <span className="strategy-note__art">{art}</span>
      <div className="strategy-note__head">
        <h3 className="strategy-note__name">
          <Link className="name-link" to={to}>
            {name}
          </Link>
        </h3>
        {notes?.suits?.includes(path.slug) && <Tag tone="up">{words.suits}</Tag>}
        {notes?.hard?.includes(path.slug) && <Tag tone="down">{words.hard}</Tag>}
      </div>
      {notes && <p className="strategy-note__text">{notes.paths[path.slug]}</p>}
      {rewards.length > 0 && (
        <p className="strategy-note__unlocks">
          {words.unlocks}:{" "}
          {rewards.map(({ label, achievement }, index) => (
            <span key={achievement.id}>
              {index > 0 && ", "}
              <Link className="text-link" to={`/unlocks#achievement-${achievement.id}`}>
                {achievement.name}
              </Link>
              {label && ` (${label})`}
            </span>
          ))}
        </p>
      )}
    </li>
  );
}

/** Whose words these are, and the wiki pages their facts were read on. */
function Sources({ sources }: { sources: readonly StrategySource[] }) {
  return (
    <p className="entity__note">
      {words.advice} {words.sources}:{" "}
      {sources.map((source, index) => (
        <span key={source.page}>
          {index > 0 && ", "}
          <a className="text-link" href={wikiPageUrl(source.page)}>
            {fill(words.source, { page: source.page, revision: source.revision })}
          </a>
        </span>
      ))}
      .
    </p>
  );
}

/** In place of the advice until it arrives, or for good when it can't be fetched. */
function Waiting({ failed }: { failed: boolean }) {
  return (
    <p className="empty-note" role="status">
      {failed ? words.failed : words.loading}
    </p>
  );
}

export function StrategiesPage() {
  const page = usePage();
  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      <Section id="paths" title={words.paths} lede={words.pathsLede}>
        <ul className="tile-grid" data-row="five" role="list">
          {gameData.paths.map((path) => (
            <li key={path.slug}>
              <Link className="tile" to={`/strategies/${path.slug}`}>
                <TilePreview pickups={pathArt(path)} />
                <span className="tile__name">{path.name}</span>
                <span className="tile__note">{path.place}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <CharacterGrid
        id="characters"
        title={words.characters}
        lede={fill(words.charactersLede, siteValues())}
        list={BASE}
        to="/strategies"
      />
      <CharacterGrid id="tainted" title={words.tainted} list={TAINTED} to="/strategies" />
    </div>
  );
}

function CharacterStrategyPage({ character }: { character: Character }) {
  const page = usePage();
  const { value, failed } = useStrategies();
  const strategy = characterStrategy(value, character.slug);
  const named = { name: character.name };

  return (
    <div className="page">
      <div className="page__group">
        <Breadcrumb to="/strategies" label={pageContent.copy.strategiesLink} current={page.h1} />
        <Entity
          art={<Portrait slug={character.slug} size="lg" />}
          name={page.h1}
          meta={<Tag>{character.tainted ? "Tainted character" : "Character"}</Tag>}
        >
          {strategy && <p className="entity__effect">{strategy.short}</p>}
          <div className="entity__actions">
            <BuildAs character={character} />
            <Link className="button" to={`/characters/${character.slug}`}>
              {fill(words.characterPage, named)}
            </Link>
          </div>
          {strategy && (
            <div className="strategy-sides">
              <section className="strategy-side" data-tone="up" aria-labelledby="strengths">
                <h2 id="strengths" className="strategy-side__title">
                  <Icon name="check" />
                  {words.strengths}
                </h2>
                <Lines lines={strategy.strengths} />
              </section>
              <section className="strategy-side" data-tone="down" aria-labelledby="dangers">
                <h2 id="dangers" className="strategy-side__title">
                  <Icon name="alert" />
                  {words.dangers}
                </h2>
                <Lines lines={strategy.dangers} />
              </section>
            </div>
          )}
        </Entity>
      </div>

      {!strategy && <Waiting failed={failed} />}
      {strategy && (
        <Section id="approaches" title={fill(words.approaches, named)}>
          <ul className="strategy-grid" role="list">
            {strategy.approaches.map((approach) => (
              <li key={approach.name} className="strategy-card">
                <h3 className="strategy-card__name">{approach.name}</h3>
                <p className="strategy-card__text">{approach.text}</p>
                <LookFor named={approach} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {strategy && (
        <Section id="every-path" title={fill(words.everyPath, named)} lede={fill(words.everyPathLede, named)}>
          <ul className="strategy-grid" role="list">
            {gameData.paths.map((path) => (
              <StrategyNote
                key={path.slug}
                art={<TilePreview pickups={pathArt(path).slice(0, 1)} />}
                to={`/strategies/${path.slug}`}
                name={path.name}
                character={character}
                path={path}
                notes={strategy}
              />
            ))}
          </ul>
          <Sources sources={strategy.sources} />
        </Section>
      )}
    </div>
  );
}

function PathStrategyPage({ path }: { path: RunPath }) {
  const page = usePage();
  const { value, failed } = useStrategies();
  const strategy = value?.paths[path.slug];
  const [art] = pathArt(path);

  return (
    <div className="page">
      <div className="page__group">
        <Breadcrumb to="/strategies" label={pageContent.copy.strategiesLink} current={page.h1} />
        <Entity art={art && <Sprite kind={art.kind} id={art.id} scale={4} />} name={page.h1}>
          {strategy && <p className="entity__effect">{strategy.short}</p>}
          <dl className="facts">
            <FactRow label={words.where}>{path.place}</FactRow>
            <FactRow label={words.marks}>{joinNames(path.marks)}</FactRow>
          </dl>
        </Entity>
      </div>

      {!strategy && <Waiting failed={failed} />}
      {strategy &&
        (["reach", "fight", "tips"] as const).map((part) => (
          <Section key={part} id={part} title={words[part]} split>
            <Lines lines={strategy[part]} size="lead" />
          </Section>
        ))}
      {strategy && (
        <Section id="helps" title={words.helps}>
          <PickupTiles named={strategy} />
        </Section>
      )}
      {strategy?.avoid && (
        <Section id="avoid" title={words.avoid}>
          <PickupTiles named={{ items: strategy.avoid }} />
        </Section>
      )}
      {strategy &&
        ([["as-character", words.asCharacter, BASE], ["as-tainted", words.asTainted, TAINTED]] as const).map(
          ([id, title, list]) => (
            <Section key={id} id={id} title={fill(title, { path: path.name })}>
              <ul className="strategy-grid" role="list">
                {list.map((character) => (
                  <StrategyNote
                    key={character.slug}
                    art={<Portrait slug={character.slug} size="sm" />}
                    to={`/strategies/${character.slug}`}
                    name={character.name}
                    character={character}
                    path={path}
                    notes={value?.characters[character.slug]}
                  />
                ))}
              </ul>
              {id === "as-tainted" && <Sources sources={strategy.sources} />}
            </Section>
          ),
        )}
    </div>
  );
}

/** `/strategies/azazel` or `/strategies/mother`: characters and paths share the address, and no name is both. */
export function StrategyPage() {
  const { slug = "" } = useParams();
  // Mounted afresh for each address: what the server sent with one page is never painted on another.
  const character = gameData.characterBySlug.get(slug);
  if (character) return <CharacterStrategyPage key={slug} character={character} />;
  const path = gameData.paths.find((p) => p.slug === slug);
  if (path) return <PathStrategyPage key={slug} path={path} />;
  return <NotFoundPage what="strategy" />;
}
