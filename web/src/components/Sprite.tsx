import pagesJson from "@data/content/pages.json";
import type { CSSProperties } from "react";
import spriteConfig from "../../sprite-config.json";
import { gameData } from "../engine/data";
import type { CardType } from "../engine/types";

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

/** The sheet's cells, in the order build-sprites.mjs packs them: a picture per type of card, then the others. */
const POCKET_CELLS = [...Object.keys(pagesJson.cardTypes), ...spriteConfig.pictures];

export type OwnPicture = CardType | "pill" | "locust" | "wisp" | "coin";

/**
 * One of the site's own pictures (data/README.md): a card, rune or pill by type, an Abyss locust, a Book of
 * Virtues wisp or a coin. The game's art for them comes with no licence. Always beside the words it goes
 * with, so it is hidden from screen readers.
 */
export function PocketArt({ type, scale = 1 }: { type: OwnPicture; scale?: 1 | 2 | 3 | 4 }) {
  const style = {
    "--sprite-x": POCKET_CELLS.indexOf(type),
    "--sprite-y": 0,
    "--sprite-columns": spriteConfig.columns,
    "--sprite-scale": scale,
  } as CSSProperties;
  return <span className="sprite" data-kind="pocket" style={style} aria-hidden="true" />;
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
