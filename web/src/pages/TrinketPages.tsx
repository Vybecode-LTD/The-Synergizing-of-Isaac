import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { StatChips, Tag } from "../components/Badges";
import {
  Breadcrumb,
  FactRow,
  PageHead,
  SearchField,
  TransformationLinks,
  WorksWithRow,
  useUrlSearch,
} from "../components/Browse";
import { GameWords } from "../components/GameWords";
import { Icon } from "../components/Icon";
import { Related } from "../components/Related";
import { Sprite } from "../components/Sprite";
import { SynergyCard } from "../components/SynergyCard";
import { MAX_TRINKETS, addTrinket } from "../engine/buildCodec";
import { gameData } from "../engine/data";
import { searchLines } from "../engine/details";
import { filterSummary, matchesQuery, parseQuery } from "../engine/search";
import { factLines, statLines, transformationNames } from "../engine/summary";
import { synergiesFor } from "../engine/synergy";
import { useBuildStore } from "../hooks/BuildStore";
import { useDetails } from "../hooks/useDetails";
import { usePage } from "../hooks/usePage";
import { pageContent } from "../seo";
import { UnlockToggle } from "../components/Unlocks";
import { NotFoundPage } from "./NotFoundPage";

export function TrinketsPage() {
  const page = usePage();
  const [query, setQuery] = useUrlSearch();
  const parsed = useMemo(() => parseQuery(query), [query]);
  // The game's lines join the search from the first letter typed (or a ?q= link), not before.
  const details = useDetails(query.trim() !== "");
  const shown = useMemo(
    () =>
      gameData.trinkets.filter((t) =>
        matchesQuery(parsed, details ? { ...t, lines: searchLines(details, "trinket", t.id) } : t),
      ),
    [parsed, details],
  );

  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      <div className="filters">
        <SearchField label="Search trinkets" placeholder="Search by name or effect…" value={query} onChange={setQuery} />
      </div>
      <p className="count" role="status">
        {shown.length === gameData.trinkets.length
          ? `${shown.length} trinkets`
          : `${shown.length} of ${gameData.trinkets.length} trinkets`}
      </p>
      {parsed.filters.length > 0 ? (
        <p className="empty-note">
          Trinkets have no room pool, quality or type: those words only narrow down items.{" "}
          <Link className="text-link" to={`/items?${new URLSearchParams({ q: query.trim() })}`}>
            See items {filterSummary(parsed.filters)}
          </Link>
          .
        </p>
      ) : shown.length === 0 ? (
        <p className="empty-note">No trinket has that in its name or effect.</p>
      ) : (
        <ul className="tile-grid" role="list">
          {shown.map((trinket) => (
            <li key={trinket.id}>
              <Link className="tile" to={`/trinkets/${trinket.slug}`}>
                <Sprite kind="trinket" id={trinket.id} scale={2} />
                <span className="tile__name">{trinket.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TrinketPage() {
  const { slug = "" } = useParams();
  const trinket = gameData.trinketBySlug.get(slug);
  const { build, setBuild } = useBuildStore();
  const navigate = useNavigate();
  const synergies = useMemo(() => (trinket ? synergiesFor("trinket", trinket.id, gameData.synergies) : []), [trinket]);
  const page = usePage();
  if (!trinket) return <NotFoundPage what="trinket" />;

  const inBuild = build.trinkets.includes(trinket.id);
  const buildFull = build.trinkets.length >= MAX_TRINKETS;
  const transformations = transformationNames(
    trinket,
    gameData.transformations,
    pageContent.copy.repentancePlusOnly,
  );

  return (
    <div className="page">
      <Breadcrumb to="/trinkets" label="Trinkets" current={trinket.name} />
      <section className="entity">
        <div className="entity__art">
          <Sprite kind="trinket" id={trinket.id} scale={4} />
        </div>
        <div className="entity__body">
          <h1 className="page-head__title">{trinket.name}</h1>
          <div className="entity__meta">
            <Tag>Trinket</Tag>
            <Tag>{trinket.dlc}</Tag>
          </div>
          <p className="entity__effect">
            {trinket.effect || `${pageContent.fallbacks.trinketEffect}.`}
          </p>
          <StatChips lines={statLines(trinket.stats)} />
          <dl className="facts">
            {factLines(trinket, pageContent.facts, gameData.achievementById).map(({ label, value }) => (
              <FactRow key={label} label={label}>
                {value}
              </FactRow>
            ))}
            {transformations && (
              <FactRow label={pageContent.copy.countsToward}>
                <TransformationLinks record={trinket} />
              </FactRow>
            )}
            <WorksWithRow kind="trinket" id={trinket.id} />
            <FactRow label={pageContent.facts.trinketId}>{trinket.id}</FactRow>
          </dl>
          <UnlockToggle unlock={trinket.unlock} />
          <div className="entity__actions">
            {inBuild ? (
              <Link className="button" data-variant="primary" to="/">
                In your build: open the builder
                <Icon name="arrow" />
              </Link>
            ) : (
              <button
                type="button"
                className="button"
                data-variant="primary"
                disabled={buildFull}
                onClick={() => {
                  setBuild(addTrinket(build, trinket.id));
                  navigate("/");
                }}
              >
                <Icon name="plus" />
                {buildFull ? "Your build is full" : "Add to my build"}
              </button>
            )}
          </div>
        </div>
      </section>

      <GameWords kind="trinket" id={trinket.id} />
      <section className="results__section" aria-labelledby="trinket-synergies">
        <h2 id="trinket-synergies" className="results__title">
          {synergies.length === 0
            ? "No synergies written down yet"
            : `${synergies.length} ${synergies.length === 1 ? "synergy" : "synergies"} with ${trinket.name}`}
        </h2>
        <p className="results__lede">{page.answer}</p>
        <div className="results__cards">
          {synergies.map((s) => (
            <SynergyCard key={s.id} synergy={s} />
          ))}
        </div>
      </section>
      <Related kind="trinket" id={trinket.id} />
    </div>
  );
}
