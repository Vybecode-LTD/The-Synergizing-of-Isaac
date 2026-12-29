import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { Tag } from "../components/Badges";
import { Breadcrumb, Entity, FactRow, PageHead } from "../components/Browse";
import { BuildAs } from "../components/BuildAs";
import { CharacterGrid } from "../components/CharacterGrid";
import { BirthrightRow } from "../components/GameWords";
import { Section } from "../components/Section";
import { Portrait, Sprite } from "../components/Sprite";
import { SynergyCard } from "../components/SynergyCard";
import { gameData } from "../engine/data";
import { unlockLine } from "../engine/summary";
import { synergiesFor } from "../engine/synergy";
import { usePage } from "../hooks/usePage";
import { fill, pageContent, startingItems } from "../seo";
import { NotFoundPage } from "./NotFoundPage";
import { UnlockToggle } from "../components/Unlocks";

export function CharactersPage() {
  const page = usePage();
  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      <CharacterGrid id="untainted" title="Characters" list={gameData.characters.filter((c) => !c.tainted)} to="/characters" />
      <CharacterGrid id="tainted" title="Tainted" list={gameData.characters.filter((c) => c.tainted)} to="/characters" />
    </div>
  );
}

export function CharacterPage() {
  const { slug = "" } = useParams();
  const character = gameData.characterBySlug.get(slug);
  const synergies = useMemo(
    () => (character ? synergiesFor("character", character.slug, gameData.synergies) : []),
    [character],
  );
  const page = usePage();
  if (!character) return <NotFoundPage what="character" />;

  const starting = startingItems(character).map((id) => gameData.itemById.get(id)!);
  const unlock =
    character.unlock === undefined ? null : unlockLine(character.unlock, gameData.achievementById, pageContent.facts);

  return (
    <div className="page">
      <div className="page__group">
        <Breadcrumb to="/characters" label="Characters" current={character.name} />
        <Entity
          art={<Portrait slug={character.slug} size="lg" />}
          name={character.name}
          meta={
            <>
              <Tag>{character.tainted ? "Tainted character" : "Character"}</Tag>
              {character.gameName && <span className="entity__aka">Shown in the game as {character.gameName}</span>}
            </>
          }
        >
          <div className="entity__actions">
            <BuildAs character={character} />
            <Link className="button" to={`/strategies/${character.slug}`}>
              {fill(pageContent.strategyWords.characterStrategy, { name: character.name })}
            </Link>
            <UnlockToggle unlock={character.unlock} />
          </div>
          <dl className="facts">
            <div className="facts__row">
              <dt className="facts__label">Starts with</dt>
              <dd className="facts__value">
                {starting.length === 0 ? (
                  pageContent.copy.noStartingItems
                ) : (
                  <ul className="inline-items" role="list">
                    {starting.map((item) => (
                      <li key={item.id}>
                        <Link className="inline-item" to={`/items/${item.slug}`}>
                          <Sprite kind="item" id={item.id} />
                          <span>{item.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
            {unlock && <FactRow label={unlock.label}>{unlock.value}</FactRow>}
            <BirthrightRow slug={character.slug} />
          </dl>
          <p className="entity__note">{pageContent.copy.startingItemsNote}</p>
        </Entity>
      </div>

      <Section
        id="character-synergies"
        title={
          synergies.length === 0
            ? "No character-only synergies written down yet"
            : `${synergies.length} ${synergies.length === 1 ? "synergy" : "synergies"} only ${character.name} gets`
        }
        lede={page.answer}
      >
        <div className="synergy-grid">
          {synergies.map((s) => (
            <SynergyCard key={s.id} synergy={s} />
          ))}
        </div>
      </Section>
    </div>
  );
}
