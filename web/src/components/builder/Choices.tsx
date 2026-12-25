import pagesJson from "@data/content/pages.json";
import { useMemo } from "react";
import { Link } from "react-router";
import { MAX_ITEMS, MAX_TRINKETS } from "../../engine/buildCodec";
import { MAX_CHOICES, bestFit, compareChoices, fitReason, partnersText, type Choice, type Pick } from "../../engine/choices";
import { gameData } from "../../engine/data";
import { searchLines } from "../../engine/details";
import { progressText } from "../../engine/summary";
import type { Build, Item, Synergy, Trinket } from "../../engine/types";
import { useDetails } from "../../hooks/useDetails";
import { QualityPips, RatingBadge, StatChips, Tag } from "../Badges";
import { EntityPicker } from "../EntityPicker";
import { Icon } from "../Icon";
import { Sprite } from "../Sprite";

/** The first gains a card lists; the rest are counted. */
const GAINS_SHOWN = 3;

function recordOf(pick: Pick): Item | Trinket {
  return pick.kind === "item" ? gameData.itemById.get(pick.id)! : gameData.trinketById.get(pick.id)!;
}

/** "Devil deal price: 2 heart containers", in the item pages' own words. */
function devilPrice(n: number): string {
  const [one, many] = pagesJson.facts.hearts;
  return `${pagesJson.facts.devilPrice}: ${(n === 1 ? one : many)!.replace("{n}", String(n))}`;
}

interface ChoicesProps {
  build: Build;
  synergies: Synergy[];
  picks: Pick[];
  onChange: (next: Pick[]) => void;
  onTake: (pick: Pick) => void;
}

/**
 * "Which should I take?" (dev plans/contracts/which-should-i-take.md): up to four pickups the player could
 * take, each with what it would add to the build on screen.
 */
export function Choices({ build, synergies, picks, onChange, onTake }: ChoicesProps) {
  const choices = useMemo(() => compareChoices(build, gameData, picks, synergies), [build, picks, synergies]);
  const fit = bestFit(choices);
  const full = picks.length >= MAX_CHOICES;
  const taken = {
    items: [...build.items, ...picks.filter((p) => p.kind === "item").map((p) => p.id)],
    trinkets: [...build.trinkets, ...picks.filter((p) => p.kind === "trinket").map((p) => p.id)],
  };

  return (
    <section className="results__section" aria-labelledby="choices-title">
      <header className="results__header">
        <h2 id="choices-title" className="results__title">
          Which should I take?
        </h2>
        <p className="results__lede">
          Facing a choice? Add up to {MAX_CHOICES} pickups you could take, and see what each would add to this build.
        </p>
      </header>

      <EntityPicker
        label="Add a pickup you could take"
        placeholder={full ? "Remove a choice to add one" : "Add a choice…"}
        taken={taken}
        onPick={(kind, id) => {
          if (!full) onChange([...picks, { kind, id }]);
        }}
      />

      {choices.length > 0 && (
        <>
          <ul className="choices" role="list" aria-label="Your choices">
            {choices.map((choice, index) => (
              <ChoiceCard
                key={`${choice.kind}-${choice.id}`}
                choice={choice}
                fit={index === fit}
                room={choice.kind === "item" ? build.items.length < MAX_ITEMS : build.trinkets.length < MAX_TRINKETS}
                onRemove={() => onChange(picks.filter((_, i) => i !== index))}
                onTake={() => onTake(choice)}
              />
            ))}
          </ul>
          <p className="summary__note">
            Best fit goes to the choice with the strongest known synergy with this build, then the most synergies,
            then a finished transformation. Quality, stats and price are yours to weigh.
          </p>
        </>
      )}
    </section>
  );
}

interface ChoiceCardProps {
  choice: Choice;
  fit: boolean;
  /** The build has space for one more of this kind. */
  room: boolean;
  onRemove: () => void;
  onTake: () => void;
}

function ChoiceCard({ choice, fit, room, onRemove, onTake }: ChoiceCardProps) {
  const record = recordOf(choice);
  const item = choice.kind === "item" ? (record as Item) : undefined;
  const href = `/${choice.kind === "item" ? "items" : "trinkets"}/${record.slug}`;
  const shown = choice.gains.slice(0, GAINS_SHOWN);
  const more = choice.gains.length - shown.length;
  // What the game says about it; its short line where the game says nothing or the lines have not arrived.
  const lines = searchLines(useDetails(), choice.kind, choice.id);

  return (
    <li className="choice" data-fit={fit || undefined} aria-label={record.name}>
      <div className="choice__head">
        <Sprite kind={choice.kind} id={choice.id} />
        <div className="choice__title">
          <Link className="choice__name" to={href}>
            {record.name}
          </Link>
          {item ? <QualityPips quality={item.quality} /> : <Tag>Trinket</Tag>}
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label={`Remove ${record.name} from the choices`}
          onClick={onRemove}
        >
          <Icon name="close" />
        </button>
      </div>

      {fit && (
        <p className="choice__fit">
          <Tag tone="accent">Best fit</Tag>
          <span>{fitReason(choice, gameData)}</span>
        </p>
      )}

      {lines.length > 0 ? (
        <ul className="game-lines" role="list" aria-label={`What the game says about ${record.name}`}>
          {lines.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      ) : (
        record.effect && <p className="choice__effect">{record.effect}</p>
      )}
      {item?.devilPrice !== undefined && <p className="choice__effect">{devilPrice(item.devilPrice)}</p>}

      {choice.gains.length === 0 ? (
        <p className="choice__none">No known synergy with this build.</p>
      ) : (
        <ul className="choice__gains" role="list" aria-label={`Synergies ${record.name} adds`}>
          {shown.map((s) => (
            <li key={s.id} className="choice__gain">
              <RatingBadge rating={s.rating} size="sm" />
              <span>{partnersText(s, choice.kind, choice.id, gameData)}</span>
            </li>
          ))}
          {more > 0 && <li className="choice__more">and {more} more</li>}
        </ul>
      )}

      {choice.transformations.length > 0 && (
        <ul className="transformations" role="list" aria-label={`Transformations ${record.name} counts toward`}>
          {choice.transformations.map((t) => (
            <li key={t.id} className="transformation" data-done={t.after.done}>
              <span className="transformation__name">{t.name}</span>
              <span className="transformation__count">{progressText(t.after)}</span>
            </li>
          ))}
        </ul>
      )}

      {choice.stats.length > 0 && <StatChips lines={choice.stats} />}

      <div className="choice__actions">
        <button
          type="button"
          className="button"
          data-variant="primary"
          data-size="sm"
          aria-label={`Take ${record.name}`}
          disabled={!room}
          onClick={onTake}
        >
          <Icon name="plus" />
          Take it
        </button>
        {!room && <span className="choice__note">Your build is full</span>}
      </div>
    </li>
  );
}
