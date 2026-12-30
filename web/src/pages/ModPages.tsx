import { Fragment } from "react";
import { Link, useParams } from "react-router";
import { Lines } from "../components/Advice";
import { Tag } from "../components/Badges";
import { Breadcrumb, Entity, FactRow, PageHead } from "../components/Browse";
import { Icon } from "../components/Icon";
import { Section } from "../components/Section";
import { gameData } from "../engine/data";
import { modDownload, modFile, type ModPart } from "../engine/mods";
import type { Mod } from "../engine/types";
import { useMods } from "../hooks/useMods";
import { usePage } from "../hooks/usePage";
import { fill, longDate, pageContent } from "../seo";
import { Chips, Table } from "./GuidePages";
import { NotFoundPage } from "./NotFoundPage";

/**
 * The mods made here (dev plans/contracts/mods.md): a list, and a page for each with its download. A mod with no
 * `size` is in testing: its page says how it is built to work and offers nothing. The server's copy says the same
 * (`_mod_hub` and `_mod` in server_copy.py).
 */

const words = pageContent.modWords;

/** Where a bug in a mod goes. The same address as MOD_BUGS_URL in api/app/server_copy.py. */
const BUGS_URL = "https://github.com/Vybecode-LTD/The-Synergizing-of-Isaac/issues/new";
const STEAM_URL = "https://steamcommunity.com/sharedfiles/filedetails/?id=";

/** The mod's own picture, always beside its name. */
function ModArt({ slug, size }: { slug: string; size: "md" | "lg" }) {
  return <img className="portrait" data-size={size} src={`/sprites/mods/${slug}.png`} alt="" />;
}

function StatusTag({ mod }: { mod: Mod }) {
  return mod.size === undefined ? <Tag>{words.testing}</Tag> : <Tag tone="up">{words.ready}</Tag>;
}

export function ModsPage() {
  const page = usePage();
  return (
    <div className="page">
      <PageHead title={page.h1} lede={page.lede} />
      <ul className="tile-grid" data-row="three" role="list">
        {gameData.mods.map((mod) => (
          <li key={mod.slug}>
            <Link className="tile" to={`/mods/${mod.slug}`}>
              <span className="tile__preview">
                <ModArt slug={mod.slug} size="md" />
              </span>
              <span className="tile__name">{mod.name}</span>
              <span className="tile__note">{mod.note}</span>
              <span className="tile__tags">
                <StatusTag mod={mod} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The ways to get it: the zip from here, and Steam once it is there. In testing, why there is neither. */
function GetIt({ mod }: { mod: Mod }) {
  const { name, size, slug, workshop } = mod;
  return (
    <>
      {size === undefined && <p className="empty-note">{words.testingNote}</p>}
      {(size !== undefined || workshop) && (
        <div className="entity__actions">
          {size !== undefined && (
            <a className="button" data-variant="primary" href={modDownload(slug)} download>
              <Icon name="download" />
              {fill(words.download, { name })}
            </a>
          )}
          {workshop && (
            <a className="button" href={`${STEAM_URL}${workshop}`} rel="noreferrer">
              {words.steam}
            </a>
          )}
          {size !== undefined && <span className="entity__note">{modFile(size)}</span>}
        </div>
      )}
      {size !== undefined && workshop && <p className="entity__note">{words.steamNote}</p>}
    </>
  );
}

function OneMod({ mod }: { mod: Mod }) {
  const page = usePage();
  const { value, failed } = useMods();
  const text = value?.[mod.slug];
  const { name, slug, version, updated } = mod;
  const ready = mod.size !== undefined;

  return (
    <div className="page">
      <div className="page__group">
        <Breadcrumb to="/mods" label={words.link} current={page.h1} />
        <Entity
          art={<ModArt slug={slug} size="lg" />}
          name={page.h1}
          meta={
            <>
              <Tag>{fill(words.version, { version })}</Tag>
              <StatusTag mod={mod} />
            </>
          }
        >
          {text && <p className="entity__effect">{text.short}</p>}
          <GetIt mod={mod} />
          <dl className="facts">
            {words.facts.map(([label, value]) => (
              <FactRow key={label} label={label!}>
                {value}
              </FactRow>
            ))}
            {updated && <FactRow label={words.updated}>{longDate(updated)}</FactRow>}
          </dl>
        </Entity>
      </div>

      {!text && (
        <p className="empty-note" role="status">
          {failed ? words.failed : words.loading}
        </p>
      )}
      {text &&
        (Object.entries(words.parts) as [ModPart, string][]).map(([part, title]) => (
          <Fragment key={part}>
            {text.parts[part] && (
              <Section id={part} title={title} split>
                <Lines lines={text.parts[part]} size="lead" />
              </Section>
            )}
            {part === "how" && text.table && (
              <Section id="table" title={text.table.title} split>
                <Table table={text.table} />
              </Section>
            )}
          </Fragment>
        ))}
      {ready && (
        <>
          <Section id="install" title={words.install} split>
            <div className="mod-install">
              <ol className="mod-steps">
                {words.steps.map((step) => (
                  <li key={step} className="mod-steps__one">
                    {fill(step, { name, slug })}
                  </li>
                ))}
              </ol>
              <p className="mod-install__after">{fill(words.after, { slug })}</p>
            </div>
          </Section>
          <Section id="bugs" title={words.bugs} split>
            <div className="prose">
              <p>{fill(words.bugsText, { name })}</p>
              <p>
                <a className="text-link" href={BUGS_URL} rel="noreferrer">
                  {words.bugsLink}
                </a>
              </p>
            </div>
          </Section>
        </>
      )}
      {text && (
        <Section id="credit" title={words.credit} split>
          <div className="prose">
            <p>{text.credit}</p>
          </div>
        </Section>
      )}
      <Section id="more" title={words.more}>
        <Chips
          links={gameData.mods.filter((m) => m !== mod).map((m) => ({ to: `/mods/${m.slug}`, label: m.name }))}
        />
      </Section>
    </div>
  );
}

export function ModPage() {
  const { slug = "" } = useParams();
  const mod = gameData.mods.find((m) => m.slug === slug);
  if (!mod) return <NotFoundPage what="mod" />;
  return <OneMod mod={mod} />;
}
