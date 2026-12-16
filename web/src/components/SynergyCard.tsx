import { Fragment, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { builderPath } from "../engine/buildCodec";
import { gameData } from "../engine/data";
import { buildFor } from "../engine/synergy";
import type { Synergy } from "../engine/types";
import { RatingBadge, Tag } from "./Badges";
import { ReportDialog } from "./ReportDialog";
import { Portrait, Sprite } from "./Sprite";

interface SynergyCardProps {
  synergy: Synergy;
  /** Show an "Open in builder" link. Off inside the builder itself. */
  openable?: boolean;
  /** Extra controls for the card's footer, such as "Delete" on a visitor's own synergy. */
  actions?: ReactNode;
}

/**
 * One known interaction: its rating, what it takes, and what happens. Anything on the site's list can be
 * reported to its owner; a visitor's own synergy is theirs to edit, so it has no report button.
 */
export function SynergyCard({ synergy, openable = true, actions }: SynergyCardProps) {
  // The dialog joins the page on the first press and stays, so a page of cards holds no idle dialogs and
  // closing it can hand focus back to the button.
  const [report, setReport] = useState<"unasked" | "open" | "closed">("unasked");
  const items = synergy.itemIds.map((id) => gameData.itemById.get(id)!);
  const trinkets = synergy.trinketIds.map((id) => gameData.trinketById.get(id)!);
  const characters = synergy.characterSlugs.map((slug) => gameData.characterBySlug.get(slug)!);
  const pieces = [
    ...items.map((item) => ({ key: `i${item.id}`, to: `/items/${item.slug}`, name: item.name, kind: "item" as const, id: item.id })),
    ...trinkets.map((t) => ({ key: `t${t.id}`, to: `/trinkets/${t.slug}`, name: t.name, kind: "trinket" as const, id: t.id })),
  ];

  const name =
    pieces.map((piece) => piece.name).join(" + ") +
    (characters.length > 0 ? ` as ${characters.map((c) => c.name).join(" or ")}` : "");

  return (
    <article className="synergy-card" data-rating={synergy.rating}>
      <RatingBadge rating={synergy.rating} />
      <div className="synergy-card__body">
        <h3 className="synergy-card__recipe">
          {pieces.map((piece, index) => (
            <Fragment key={piece.key}>
              {index > 0 && (
                <span className="synergy-card__plus" aria-hidden="true">
                  +
                </span>
              )}
              <Link className="synergy-card__piece" to={piece.to}>
                <Sprite kind={piece.kind} id={piece.id} />
                <span>{piece.name}</span>
              </Link>
            </Fragment>
          ))}
        </h3>
        {characters.length > 0 && (
          <p className="synergy-card__characters">
            <span>as</span>
            {characters.map((c) => (
              <Link key={c.slug} className="synergy-card__character" to={`/characters/${c.slug}`}>
                <Portrait slug={c.slug} size="sm" />
                <span>{c.name}</span>
              </Link>
            ))}
          </p>
        )}
        <p className="synergy-card__text">{synergy.description}</p>
        <div className="synergy-card__footer">
          {synergy.custom && <Tag tone="accent">Yours</Tag>}
          {synergy.community && <Tag>Community</Tag>}
          {openable && (
            // Every build's address is a copy of "/" to a crawler, and there is no end of them
            // (dev plans/seo-2026-12-16.md).
            <Link className="text-link" rel="nofollow" to={builderPath(buildFor(synergy))}>
              Open in builder
            </Link>
          )}
          {actions}
          {!synergy.custom && (
            <button
              type="button"
              className="synergy-card__report"
              aria-label={`This looks wrong: ${name}`}
              onClick={() => setReport("open")}
            >
              This looks wrong
            </button>
          )}
        </div>
      </div>
      {report !== "unasked" && (
        <ReportDialog synergy={synergy} open={report === "open"} onClose={() => setReport("closed")} />
      )}
    </article>
  );
}
