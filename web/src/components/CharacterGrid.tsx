import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Character } from "../engine/types";
import { Section } from "./Section";
import { Portrait } from "./Sprite";

interface CharacterGridProps {
  id: string;
  title: string;
  lede?: ReactNode;
  list: readonly Character[];
  /** Where a tile leads: each character's page, or their strategy. */
  to: "/characters" | "/strategies";
}

/** Characters as tiles: a portrait and a name. */
export function CharacterGrid({ id, title, lede, list, to }: CharacterGridProps) {
  return (
    <Section id={id} title={title} lede={lede}>
      <ul className="tile-grid" role="list">
        {list.map((c) => (
          <li key={c.slug}>
            <Link className="tile" to={`${to}/${c.slug}`}>
              <Portrait slug={c.slug} />
              <span className="tile__name">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
