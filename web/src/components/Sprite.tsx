import type { CSSProperties } from "react";
import spriteConfig from "../../sprite-config.json";
import { gameData } from "../engine/data";

interface SpriteProps {
  kind: "item" | "trinket";
  id: number;
  /** Whole multiples of the 32px art, so pixels stay square. */
  scale?: 1 | 2 | 3 | 4;
  /** Leave out when the name is written next to the sprite. */
  label?: string;
}

/** One cell of the item or trinket sheet. Position is the entry's index in its list. */
export function Sprite({ kind, id, scale = 1, label }: SpriteProps) {
  const index = (kind === "item" ? gameData.itemIndex : gameData.trinketIndex).get(id) ?? 0;
  const style = {
    "--sprite-x": index % spriteConfig.columns,
    "--sprite-y": Math.floor(index / spriteConfig.columns),
    "--sprite-columns": spriteConfig.columns,
    "--sprite-scale": scale,
  } as CSSProperties;
  return label ? (
    <span className="sprite" data-kind={kind} style={style} role="img" aria-label={label} />
  ) : (
    <span className="sprite" data-kind={kind} style={style} aria-hidden="true" />
  );
}

const slugs = (list: readonly { slug: string }[]) => list.map(({ slug }) => slug);

/** The sheet's folders and what is in each, in the order build-sprites.mjs packs them. */
const OWN = {
  pictures: spriteConfig.pictures,
  cards: slugs(gameData.cards),
  pills: slugs(gameData.pills),
  rooms: slugs(gameData.guides.rooms),
  challenges: slugs(gameData.guides.challenges),
};

/** Each picture's cell, by folder and name: "cards/the-fool". */
export const OWN_CELLS: ReadonlyMap<string, number> = new Map(
  Object.entries(OWN)
    .flatMap(([folder, names]) => names.map((name) => `${folder}/${name}`))
    .map((name, index) => [name, index]),
);

/**
 * One of the site's own pictures (data/README.md): a card, rune, pill, room or challenge by its address, or a
 * locust, wisp or coin. The game's art for them comes with no licence. Always beside the words it goes with, so
 * it is hidden from screen readers.
 */
export function OwnArt({ of, name, scale = 1 }: { of: keyof typeof OWN; name: string; scale?: 1 | 2 | 3 | 4 }) {
  const index = OWN_CELLS.get(`${of}/${name}`);
  if (index === undefined) return null;
  const style = {
    "--sprite-x": index % spriteConfig.columns,
    "--sprite-y": Math.floor(index / spriteConfig.columns),
    "--sprite-columns": spriteConfig.columns,
    "--sprite-scale": scale,
  } as CSSProperties;
  return <span className="sprite" data-kind="own" style={style} aria-hidden="true" />;
}

/**
 * Where a boss's picture would be: the owner's words in a circle (decision 0012), the same for every boss.
 * `label` is those words, for the one on a boss's own page; a list of a hundred says them to nobody.
 */
export function BossBadge({ label = "" }: { label?: string }) {
  return <img className="boss-badge" src="/sprites/boss-badge.svg" alt={label} width={144} height={144} />;
}

interface PortraitProps {
  slug: string;
  size?: "sm" | "md" | "lg";
  label?: string;
}

/** A character's portrait. */
export function Portrait({ slug, size = "md", label = "" }: PortraitProps) {
  return (
    <img className="portrait" data-size={size} src={`/sprites/characters/${slug}.png`} alt={label} loading="lazy" />
  );
}
