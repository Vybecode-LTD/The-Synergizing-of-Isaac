import { Link, useNavigate } from "react-router";
import type { Character } from "../engine/types";
import { useBuildStore } from "../hooks/BuildStore";
import { Icon } from "./Icon";

/** "Build as Azazel": puts the character in the visitor's build and opens the builder. */
export function BuildAs({ character }: { character: Character }) {
  const { build, setBuild } = useBuildStore();
  const navigate = useNavigate();
  if (build.character === character.slug) {
    return (
      <Link className="button" data-variant="primary" to="/">
        You&rsquo;re playing {character.name}: open the builder
        <Icon name="arrow" />
      </Link>
    );
  }
  return (
    <button
      type="button"
      className="button"
      data-variant="primary"
      onClick={() => {
        setBuild({ ...build, character: character.slug });
        navigate("/");
      }}
    >
      Build as {character.name}
      <Icon name="arrow" />
    </button>
  );
}
