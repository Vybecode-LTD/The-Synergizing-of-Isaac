import { Portrait, Sprite } from "../components/Sprite";
import { gameData } from "../engine/data";

export interface Members {
  itemIds: number[];
  trinketIds: number[];
  characterSlugs: string[];
}

/** The names of a row's members. One the roster no longer has keeps its number, so the row still reads. */
export function memberNames({ itemIds, trinketIds, characterSlugs }: Members) {
  return {
    items: itemIds.map((id) => ({ id, name: gameData.itemById.get(id)?.name ?? `Item ${id}` })),
    trinkets: trinketIds.map((id) => ({ id, name: gameData.trinketById.get(id)?.name ?? `Trinket ${id}` })),
    characters: characterSlugs.map((slug) => ({ slug, name: gameData.characterBySlug.get(slug)?.name ?? slug })),
  };
}

/** What a submission or a report is about, as its card's heading at /admin. */
export function AdminRecipe({ id, members }: { id: string; members: Members }) {
  const { items, trinkets, characters } = memberNames(members);
  const pieces = [
    ...items.map((item) => ({ kind: "item" as const, ...item })),
    ...trinkets.map((trinket) => ({ kind: "trinket" as const, ...trinket })),
  ];
  return (
    <h3 id={id} className="admin-sub__recipe">
      {pieces.map((p, n) => (
        <span key={`${p.kind}${p.id}`} className="admin-sub__piece">
          {n > 0 && (
            <span className="admin-sub__plus" aria-hidden="true">
              +
            </span>
          )}
          <Sprite kind={p.kind} id={p.id} />
          {p.name}
        </span>
      ))}
      {characters.map((c) => (
        <span key={c.slug} className="admin-sub__piece">
          <span className="admin-sub__as">as</span>
          <Portrait slug={c.slug} size="sm" />
          {c.name}
        </span>
      ))}
    </h3>
  );
}
