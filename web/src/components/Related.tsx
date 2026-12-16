import { Link } from "react-router";
import { mainPools, related } from "../engine/browse";
import { gameData } from "../engine/data";
import { fill, pageContent } from "../seo";
import { QualityPips } from "./Badges";
import { Sprite } from "./Sprite";

const GROUPS = mainPools(gameData);

/**
 * "More Devil Room items": what to open next from an item's or trinket's page. The server's copy lists the
 * same ones (`_related` in api/app/server_copy.py).
 */
export function Related({ kind, id }: { kind: "item" | "trinket"; id: number }) {
  const { pool, ids } = related(kind, id, GROUPS, gameData.trinkets);
  const { copy } = pageContent;
  const title =
    kind === "trinket" ? copy.relatedTrinkets : pool ? fill(copy.relatedPool, { pool }) : copy.relatedItems;
  return (
    <section className="results__section" aria-labelledby="related">
      <h2 id="related" className="results__title">
        {title}
      </h2>
      <ul className="tile-grid" role="list">
        {ids.map((other) => {
          const item = kind === "item" ? gameData.itemById.get(other)! : null;
          const record = item ?? gameData.trinketById.get(other)!;
          return (
            <li key={other}>
              <Link className="tile" to={`/${kind}s/${record.slug}`}>
                <Sprite kind={kind} id={other} scale={2} />
                <span className="tile__name">{record.name}</span>
                {item && <QualityPips quality={item.quality} />}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
