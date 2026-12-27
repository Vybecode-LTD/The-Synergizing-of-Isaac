import { Link, useParams } from "react-router";
import { Tag } from "../components/Badges";
import { Breadcrumb, PageHead, TilePreview } from "../components/Browse";
import { Sprite } from "../components/Sprite";
import { transformationCount, transformationMembers, transformationNeeds, wikiPageUrl } from "../engine/browse";
import { gameData } from "../engine/data";
import { usePage } from "../hooks/usePage";
import { fill, pageContent } from "../seo";
import { NotFoundPage } from "./NotFoundPage";

export function TransformationsPage() {
  const page = usePage();
  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      <ul className="tile-grid" data-row="five" role="list" aria-label={page.h1}>
        {gameData.transformations.map((t) => {
          const { plusOnly } = transformationCount(t);
          return (
            <li key={t.id}>
              <Link className="tile" to={`/transformations/${t.id}`}>
                <TilePreview
                  pickups={transformationMembers(t, gameData).map(({ kind, record }) => ({ kind, id: record.id }))}
                />
                <span className="tile__name">{t.name}</span>
                <span className="tile__tags">
                  <Tag>{transformationNeeds(t, "transformationNeeds")}</Tag>
                  {plusOnly && <Tag tone="accent">{pageContent.copy.plusOnlyTag}</Tag>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TransformationPage() {
  const { slug = "" } = useParams();
  const page = usePage();
  const t = page.transformation;
  if (!t || t.id !== slug) return <NotFoundPage what="transformation" />;

  return (
    <div className="page">
      <div className="page__group">
        <Breadcrumb to="/transformations" label={pageContent.copy.transformationsLink} current={t.name} />
        <PageHead title={page.h1} lede={page.lede} />
      </div>
      <div className="page__group">
        <ul className="tile-grid" role="list" aria-label={page.h1}>
          {transformationMembers(t, gameData).map(({ kind, record, plusOnly }) => (
            <li key={`${kind}-${record.id}`}>
              <Link className="tile" to={`/${kind}s/${record.slug}`}>
                <Sprite kind={kind} id={record.id} scale={2} />
                <span className="tile__name">{record.name}</span>
                {kind === "trinket" && <Tag>Trinket</Tag>}
                {plusOnly && <Tag tone="accent">{pageContent.copy.plusOnlyTag}</Tag>}
              </Link>
            </li>
          ))}
        </ul>
        {t.note && <p className="entity__note">{t.note}</p>}
        <p className="entity__note">
          <a className="text-link" href={wikiPageUrl(t.page)}>
            {fill(pageContent.copy.transformationSource, { name: t.name, revision: t.revision })}
          </a>
        </p>
      </div>
    </div>
  );
}
