import { useId, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { gameData } from "../../engine/data";
import { searchLines } from "../../engine/details";
import type { Build, Item, Trinket } from "../../engine/types";
import { useDetails } from "../../hooks/useDetails";
import { pageContent } from "../../seo";
import { Sprite } from "../Sprite";
import { startingOnShelf } from "./BuildShelf";

interface Row {
  kind: "item" | "trinket";
  record: Item | Trinket;
}

/** Every pickup on the shelf, in the shelf's order: what the character starts with, the items, the trinkets. */
function shelfRows(build: Build): Row[] {
  const items = [...startingOnShelf(build), ...build.items].map(
    (id): Row => ({ kind: "item", record: gameData.itemById.get(id)! }),
  );
  const trinkets = build.trinkets.map((id): Row => ({ kind: "trinket", record: gameData.trinketById.get(id)! }));
  return [...items, ...trinkets];
}

/**
 * "What each one does" (dev plans/contracts/game-lines-and-lookups.md): under the shelf, closed until
 * pressed, every pickup on it with the game's own description lines. Where the game has no line for a
 * pickup, or the lines have not arrived, its short line; where it has neither, the pages' fallback. The
 * lines are fetched when the list is first opened. Nothing for a shelf with no pickup.
 *
 * `children`: what else can be done with the build, in the same row as the button.
 */
export function BuildWords({ build, children }: { build: Build; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const details = useDetails(open);
  const listId = useId();
  const rows = shelfRows(build);
  if (rows.length === 0) return children ? <div className="builder__actions">{children}</div> : null;

  return (
    <div className="build-words">
      <div className="builder__actions">
        <button
          type="button"
          className="button"
          data-size="sm"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide what each one does" : "What each one does"}
        </button>
        {children}
      </div>
      <ul id={listId} className="build-words__list" role="list" aria-label="What each pickup does" hidden={!open}>
        {open &&
          rows.map(({ kind, record }) => {
            const lines = searchLines(details, kind, record.id);
            const fallback = kind === "item" ? pageContent.fallbacks.itemEffect : pageContent.fallbacks.trinketEffect;
            const says = lines.length > 0 ? lines : [record.effect || `${fallback}.`];
            return (
              <li key={`${kind}-${record.id}`} className="build-words__row">
                <Sprite kind={kind} id={record.id} />
                <div className="build-words__text">
                  <Link className="name-link" to={`/${kind === "item" ? "items" : "trinkets"}/${record.slug}`}>
                    {record.name}
                  </Link>
                  <ul className="game-lines" role="list">
                    {says.map((line, index) => (
                      <li key={index}>{line}</li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
      </ul>
    </div>
  );
}
