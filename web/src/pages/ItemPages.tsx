import { Fragment, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { QualityPips, StatChips, Tag } from "../components/Badges";
import {
  Breadcrumb,
  FactRow,
  PageHead,
  SearchField,
  SearchHints,
  ToggleGroup,
  TransformationLinks,
  WorksWithRow,
  toggled,
  useUrlSearch,
} from "../components/Browse";
import { GameWords } from "../components/GameWords";
import { Icon } from "../components/Icon";
import { Related } from "../components/Related";
import { Sprite } from "../components/Sprite";
import { SynergyCard } from "../components/SynergyCard";
import { MAX_ITEMS, addItem } from "../engine/buildCodec";
import { gameData } from "../engine/data";
import { poolSlug } from "../engine/browse";
import { searchLines } from "../engine/details";
import { filterSummary, matchesQuery, parseQuery } from "../engine/search";
import { POOL_NAMES, factLines, statLines, transformationNames } from "../engine/summary";
import { synergiesFor } from "../engine/synergy";
import { useBuildStore } from "../hooks/BuildStore";
import { useDetails } from "../hooks/useDetails";
import { usePage } from "../hooks/usePage";
import { pageContent } from "../seo";
import { UnlockToggle } from "../components/Unlocks";
import { NotFoundPage } from "./NotFoundPage";

const QUALITIES = [4, 3, 2, 1, 0].map((q) => ({ value: q, label: `Quality ${q}` }));
const TYPES = [
  { value: "passive" as const, label: "Passive" },
  { value: "active" as const, label: "Active" },
];

/** Searches the hint line offers; each is a phrase `parseQuery` knows (search.test.ts). */
const ITEM_HINTS = ["angel room", "devil deal", "secret room", "shop", "quality 4"];

export function ItemsPage() {
  const page = usePage();
  const [query, setQuery] = useUrlSearch();
  const [qualities, setQualities] = useState<ReadonlySet<number>>(new Set());
  const [types, setTypes] = useState<ReadonlySet<"active" | "passive">>(new Set());
  const parsed = useMemo(() => parseQuery(query), [query]);
  // The game's lines join the search from the first letter typed (or a ?q= link), not before.
  const details = useDetails(query.trim() !== "");

  const shown = useMemo(
    () =>
      gameData.items.filter(
        (item) =>
          (qualities.size === 0 || qualities.has(item.quality)) &&
          (types.size === 0 || types.has(item.type)) &&
          matchesQuery(parsed, details ? { ...item, lines: searchLines(details, "item", item.id) } : item),
      ),
    [parsed, qualities, types, details],
  );
  const summary = filterSummary(parsed.filters);

  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      <div className="filters">
        <SearchField
          label="Search items"
          placeholder="Search by name, effect or room…"
          value={query}
          onChange={setQuery}
        />
        <ToggleGroup
          label="Quality"
          options={QUALITIES}
          selected={qualities}
          onToggle={(q) => setQualities(toggled(qualities, q))}
        />
        <ToggleGroup label="Type" options={TYPES} selected={types} onToggle={(t) => setTypes(toggled(types, t))} />
        <SearchHints lead="Search where an item is found, or its quality. Try" hints={ITEM_HINTS} onPick={setQuery} />
      </div>
      <p className="count" role="status">
        {shown.length === gameData.items.length
          ? `${shown.length} items`
          : `${shown.length} of ${gameData.items.length} items`}
        {summary && ` · ${summary}`}
      </p>
      {shown.length === 0 ? (
        <p className="empty-note">No item matches those filters. Clear one to see more.</p>
      ) : (
        <ul className="tile-grid" role="list">
          {shown.map((item) => (
            <li key={item.id}>
              <Link className="tile" to={`/items/${item.slug}`}>
                <Sprite kind="item" id={item.id} scale={2} />
                <span className="tile__name">{item.name}</span>
                <QualityPips quality={item.quality} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ItemPage() {
  const { slug = "" } = useParams();
  const item = gameData.itemBySlug.get(slug);
  const { build, setBuild } = useBuildStore();
  const navigate = useNavigate();
  const synergies = useMemo(() => (item ? synergiesFor("item", item.id, gameData.synergies) : []), [item]);
  const page = usePage();
  if (!item) return <NotFoundPage what="item" />;

  const inBuild = build.items.includes(item.id);
  const buildFull = build.items.length >= MAX_ITEMS;
  const pools = (item.pools ?? [])
    .map((pool) => ({ pool, label: POOL_NAMES[pool] ?? pool }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const transformations = transformationNames(
    item,
    gameData.transformations,
    pageContent.copy.repentancePlusOnly,
  );

  return (
    <div className="page">
      <Breadcrumb to="/items" label="Items" current={item.name} />
      <section className="entity">
        <div className="entity__art">
          <Sprite kind="item" id={item.id} scale={4} />
        </div>
        <div className="entity__body">
          <h1 className="page-head__title">{item.name}</h1>
          <div className="entity__meta">
            <span className="entity__quality">
              <QualityPips quality={item.quality} />
              <span>Quality {item.quality}</span>
            </span>
            <Tag>{item.type === "active" ? "Active item" : "Passive item"}</Tag>
            {item.familiar && <Tag>{pageContent.facts.familiar}</Tag>}
            <Tag>{item.dlc}</Tag>
          </div>
          <p className="entity__effect">
            {item.effect || `${pageContent.fallbacks.itemEffect}.`}
          </p>
          <StatChips lines={statLines(item.stats)} />
          <dl className="facts">
            {factLines(item, pageContent.facts, gameData.achievementById).map(({ label, value }) => (
              <FactRow key={label} label={label}>
                {value}
              </FactRow>
            ))}
            {transformations && (
              <FactRow label={pageContent.copy.countsToward}>
                <TransformationLinks record={item} />
              </FactRow>
            )}
            {pools.length > 0 && (
              <FactRow label="Found in" wide>
                {pools.map(({ pool, label }, index) => (
                  <Fragment key={pool}>
                    {index > 0 && ", "}
                    <Link className="text-link" to={`/pools/${poolSlug(label)}`}>
                      {label}
                    </Link>
                  </Fragment>
                ))}
              </FactRow>
            )}
            <WorksWithRow kind="item" id={item.id} />
            <FactRow label={pageContent.facts.itemId}>{item.id}</FactRow>
          </dl>
          <UnlockToggle unlock={item.unlock} />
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
                  setBuild(addItem(build, item.id));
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

      <GameWords kind="item" id={item.id} />
      <section className="results__section" aria-labelledby="item-synergies">
        <h2 id="item-synergies" className="results__title">
          {synergies.length === 0
            ? "No synergies written down yet"
            : `${synergies.length} ${synergies.length === 1 ? "synergy" : "synergies"} with ${item.name}`}
        </h2>
        <p className="results__lede">{page.answer}</p>
        <div className="results__cards">
          {synergies.map((s) => (
            <SynergyCard key={s.id} synergy={s} />
          ))}
        </div>
      </section>
      <Related kind="item" id={item.id} />
    </div>
  );
}
