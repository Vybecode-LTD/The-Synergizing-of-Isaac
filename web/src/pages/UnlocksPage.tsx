import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Tag } from "../components/Badges";
import { PageHead } from "../components/Browse";
import { Dialog } from "../components/Dialog";
import { Sprite } from "../components/Sprite";
import { gameData } from "../engine/data";
import { counted } from "../engine/summary";
import type { Achievement } from "../engine/types";
import { unlockGroups, worthUnlocking } from "../engine/unlocks";
import { usePage } from "../hooks/usePage";
import { useUnlocks } from "../hooks/useUnlocks";
import { fill, pageContent, siteValues } from "../seo";

/**
 * `/unlocks` (dev plans/contracts/unlock-checklist.md): every achievement, ticked off in this browser. The server
 * writes the same list for crawlers (`_achievement_row` in api/app/server_copy.py), grouped by the same rule.
 */
const GROUPS = unlockGroups(gameData.achievements);
const ALL_IDS = gameData.achievements.map((a) => a.id);
const FILTERS = ["all", "locked", "unlocked"] as const;
type Filter = (typeof FILTERS)[number];
const copy = pageContent.copy;

/** What an achievement unlocks, as links to the pages the site has. */
function Unlocked({ a }: { a: Achievement }) {
  const pickups = [
    ...(a.items ?? []).map((id) => ({ kind: "item" as const, record: gameData.itemById.get(id)! })),
    ...(a.trinkets ?? []).map((id) => ({ kind: "trinket" as const, record: gameData.trinketById.get(id)! })),
  ];
  const characters = (a.characters ?? []).map((slug) => gameData.characterBySlug.get(slug)!);
  if (pickups.length === 0 && characters.length === 0) return null;
  return (
    <ul className="inline-items unlock-row__unlocks" role="list" aria-label={`${copy.unlocksWord}:`}>
      {characters.map((c) => (
        <li key={c.slug}>
          <Link className="inline-item" to={`/characters/${c.slug}`}>
            {c.name}
          </Link>
        </li>
      ))}
      {pickups.map(({ kind, record }) => (
        <li key={`${kind}-${record.id}`}>
          <Link className="inline-item" to={`/${kind}s/${record.slug}`}>
            <Sprite kind={kind} id={record.id} />
            <span>{record.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function UnlockRow({ a, ticked, onToggle }: { a: Achievement; ticked: boolean; onToggle: (id: number) => void }) {
  return (
    <li id={`achievement-${a.id}`} className="unlock-row">
      <div className="unlock-row__head">
        <label className="unlock-row__check">
          <input className="unlock-box" type="checkbox" checked={ticked} onChange={() => onToggle(a.id)} />
          <span className="unlock-row__name">{a.name}</span>{" "}
          <span className="unlock-row__number">#{a.id}</span>
        </label>
        {a.plus && <Tag>{copy.plusOnlyTag}</Tag>}
      </div>
      <p className="unlock-row__how" data-known={Boolean(a.how)}>
        {a.how ?? copy.unlockHowUnknown}
      </p>
      <Unlocked a={a} />
    </li>
  );
}

/**
 * The locked items and trinkets in the most synergies, once the visitor has said what they have. `reveal` runs
 * before a link to a row is followed, so a filter can't hide the row it points at (Codex on PR #31).
 */
function WorthUnlocking({ have, reveal }: { have: ReadonlySet<number>; reveal: () => void }) {
  const worth = useMemo(() => worthUnlocking(have, gameData), [have]);
  return (
    <section className="results__section" aria-labelledby="unlocks-worth">
      <header className="results__header">
        <h2 id="unlocks-worth" className="results__title">
          {copy.worthUnlocking}
        </h2>
        <p className="results__lede">{copy.worthUnlockingLede}</p>
      </header>
      {worth.length === 0 ? (
        <p className="empty-note">{copy.worthUnlockingNone}</p>
      ) : (
        <ol className="worth-list" role="list">
          {worth.map((w) => (
            <li key={`${w.kind}-${w.id}`} className="worth-list__item">
              <Link className="inline-item" to={`/${w.kind}s/${w.slug}`}>
                <Sprite kind={w.kind} id={w.id} />
                <span>{w.name}</span>
              </Link>
              <span className="count">{counted(copy.worthUnlockingCount, w.synergies)}</span>
              <Link className="text-link worth-list__how" to={`#achievement-${w.achievement.id}`} onClick={reveal}>
                {w.achievement.how ?? `Achievement ${w.achievement.id}`}
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function UnlocksPage() {
  const page = usePage();
  const { have, started, toggle, setAll } = useUnlocks();
  const [filter, setFilter] = useState<Filter>("all");
  const [asking, setAsking] = useState(false);
  const shows = (a: Achievement) => filter === "all" || (filter === "unlocked") === have.has(a.id);

  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      <p className="entity__note">{fill(copy.unlocksSource, siteValues())}</p>
      <div className="unlocks__bar">
        <p className="unlocks__progress" aria-live="polite">
          {fill(copy.unlocksProgress, { have: have.size, n: ALL_IDS.length })}
        </p>
        <div className="segmented" role="group" aria-label={copy.unlocksFilter}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className="segmented__option"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {copy.unlocksFilters[f]}
            </button>
          ))}
        </div>
        <div className="unlocks__actions">
          <button
            type="button"
            className="button"
            data-size="sm"
            disabled={have.size === ALL_IDS.length}
            onClick={() => setAll(ALL_IDS)}
          >
            {copy.unlocksTickAll}
          </button>
          <button type="button" className="button" data-size="sm" disabled={!started} onClick={() => setAsking(true)}>
            {copy.unlocksUntickAll}
          </button>
        </div>
      </div>
      {started && (
        // Every suggestion is still locked, so only Unlocked hides its row.
        <WorthUnlocking have={have} reveal={() => filter === "unlocked" && setFilter("all")} />
      )}
      {GROUPS.map((group) => {
        const rows = group.achievements.filter(shows);
        const ticked = group.achievements.filter((a) => have.has(a.id)).length;
        return (
          <section key={group.id} className="results__section" aria-labelledby={`unlocks-${group.id}`}>
            <h2 id={`unlocks-${group.id}`} className="results__title">
              {copy.unlockGroups[group.id]}{" "}
              <span className="count">
                {fill(copy.unlocksProgress, { have: ticked, n: group.achievements.length })}
              </span>
            </h2>
            {rows.length === 0 ? (
              <p className="empty-note">{copy.unlocksNoneShown}</p>
            ) : (
              <ul className="unlock-list" role="list">
                {rows.map((a) => (
                  <UnlockRow key={a.id} a={a} ticked={have.has(a.id)} onToggle={toggle} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <Dialog open={asking} title={copy.unlocksUntickAll} onClose={() => setAsking(false)}>
        <p>{fill(copy.unlocksUntickAsk, { have: have.size })}</p>
        <div className="dialog__actions">
          <button type="button" className="button" data-variant="quiet" onClick={() => setAsking(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="button"
            data-variant="primary"
            onClick={() => {
              setAll([]);
              setAsking(false);
            }}
          >
            {copy.unlocksUntickAll}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
