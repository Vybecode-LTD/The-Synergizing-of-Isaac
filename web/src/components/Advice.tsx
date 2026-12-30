import { Link } from "react-router";
import { wikiPageUrl } from "../engine/browse";
import { gameData } from "../engine/data";
import { type NamedPickups, type StrategyPickup, strategyPickups, type StrategySource } from "../engine/strategies";
import { fill, pageContent } from "../seo";
import { PocketArt, Sprite } from "./Sprite";

/** What the strategies' and the guides' pages share: lines of advice, the pickups they name, and their sources. */

const words = pageContent.strategyWords;

export function PickupArt({ pickup, scale = 1 }: { pickup: StrategyPickup; scale?: 1 | 2 }) {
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

/** What helps, or what to leave alone, each a tile as on every other list of pickups. */
export function PickupTiles({ named }: { named: NamedPickups }) {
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

export function Lines({ lines, size }: { lines: readonly string[]; size?: "lead" }) {
  return (
    <ul className="strategy-lines" data-size={size}>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

/** Whose words these are, and the wiki pages their facts were read on. */
export function Sources({ sources }: { sources: readonly StrategySource[] }) {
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
