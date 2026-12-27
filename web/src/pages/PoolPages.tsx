import { Link, useParams } from "react-router";
import { QualityPips, Tag } from "../components/Badges";
import { Breadcrumb, PageHead, TilePreview } from "../components/Browse";
import { Section } from "../components/Section";
import { Sprite } from "../components/Sprite";
import { poolList } from "../engine/browse";
import { gameData } from "../engine/data";
import { usePage } from "../hooks/usePage";
import { pageContent } from "../seo";
import { NotFoundPage } from "./NotFoundPage";

const POOLS = poolList(gameData);

/** Items as tiles, in the order given: a pool's list is best quality first. */
function ItemTiles({ ids, label }: { ids: number[]; label: string }) {
  return (
    <ul className="tile-grid" role="list" aria-label={label}>
      {ids.map((id) => {
        const item = gameData.itemById.get(id)!;
        return (
          <li key={id}>
            <Link className="tile" to={`/items/${item.slug}`}>
              <Sprite kind="item" id={item.id} scale={2} />
              <span className="tile__name">{item.name}</span>
              <QualityPips quality={item.quality} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function PoolsPage() {
  const page = usePage();
  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      <ul className="tile-grid" data-row="six" role="list" aria-label={page.h1}>
        {POOLS.map((pool) => (
          <li key={pool.id}>
            <Link className="tile" to={`/pools/${pool.slug}`}>
              <TilePreview pickups={pool.items.map((id) => ({ kind: "item", id }))} />
              <span className="tile__name">{pool.name}</span>
              <Tag>{`${pool.items.length} items`}</Tag>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PoolPage() {
  const { slug = "" } = useParams();
  const page = usePage();
  const pool = page.pool;
  if (!pool || pool.slug !== slug) return <NotFoundPage what="pool" />;

  const plus = [
    { key: "added", title: pageContent.copy.poolPlusAdded, ids: pool.plusAdded },
    { key: "removed", title: pageContent.copy.poolPlusRemoved, ids: pool.plusRemoved },
  ].filter((section) => section.ids.length > 0);

  return (
    <div className="page">
      <div className="page__group">
        <Breadcrumb to="/pools" label={pageContent.copy.poolsLink} current={pool.name} />
        <PageHead title={page.h1} lede={page.lede} />
      </div>
      <ItemTiles ids={pool.items} label={page.h1} />
      {plus.map((section) => (
        <Section key={section.key} id={`pool-plus-${section.key}`} title={section.title}>
          <ItemTiles ids={section.ids} label={section.title} />
        </Section>
      ))}
    </div>
  );
}
