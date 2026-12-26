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

/** The picture each type of card has, and a pill: the sheet's cells, in the order build-sprites.mjs packs them. */
const POCKET_CELLS = [...Object.keys(pagesJson.cardTypes), "pill"];

/**
 * The site's own picture of a card, rune or pill, one per type (data/README.md): the game's art for them comes
 * with no licence. Always beside the name, so it is hidden from screen readers.
 */
export function PocketArt({ type, scale = 1 }: { type: CardType | "pill"; scale?: 1 | 2 | 3 | 4 }) {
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
