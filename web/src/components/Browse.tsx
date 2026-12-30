import pagesJson from "@data/content/pages.json";
import { Fragment, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { pocketLists } from "../engine/browse";
import { gameData } from "../engine/data";
import type { Item } from "../engine/types";
import { Icon } from "./Icon";
import { Sprite } from "./Sprite";

/** The title block every browse and detail page opens with. */
export function PageHead({ title, lede, children }: { title: string; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head">
      <h1 className="page-head__title">{title}</h1>
      {lede && <p className="page-head__lede">{lede}</p>}
      {children}
    </header>
  );
}

export function Breadcrumb({ to, label, current }: { to: string; label: string; current: string }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link className="text-link" to={to}>
        {label}
      </Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{current}</span>
    </nav>
  );
}

/** The first few pickups of what a tile leads to: a pool, a transformation. The tile's name says the rest. */
export function TilePreview({ pickups }: { pickups: readonly { kind: "item" | "trinket"; id: number }[] }) {
  return (
    <span className="tile__preview">
      {pickups.slice(0, 3).map(({ kind, id }) => (
        <Sprite key={`${kind}-${id}`} kind={kind} id={id} />
      ))}
    </span>
  );
}

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

/** A plain filter box for a list on the same page. */
export function SearchField({ label, placeholder, value, onChange }: SearchFieldProps) {
  return (
    <label className="search-field">
      <span className="visually-hidden">{label}</span>
      <Icon name="search" />
      <input
        className="search-field__input"
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

/**
 * What a pickup counts toward, each name a link to its transformation's page. Reads as `transformationNames`
 * writes it: "Conjoined, Seraphim (Repentance+ only)".
 */
export function TransformationLinks({ record }: { record: Pick<Item, "transformations" | "transformationsPlus"> }) {
  const names = new Map(gameData.transformations.map((t) => [t.id, t.name]));
  const links = [
    ...(record.transformations ?? []).map((id) => ({ id, text: names.get(id) ?? id })),
    ...(record.transformationsPlus ?? []).map((id) => ({
      id,
      text: pagesJson.copy.repentancePlusOnly.replace("{name}", names.get(id) ?? id),
    })),
  ];
  return (
    <>
      {links.map(({ id, text }, index) => (
        <Fragment key={id}>
          {index > 0 && ", "}
          <Link className="text-link" to={`/transformations/${id}`}>
            {text}
          </Link>
        </Fragment>
      ))}
    </>
  );
}

interface EntityProps {
  art: ReactNode;
  /** "none" for a picture that is a shape of its own: the bosses' round badge. */
  frame?: "none";
  name: string;
  /** Quality, type and where it comes from, under the name. */
  meta?: ReactNode;
  children: ReactNode;
}

/** Letters in the longest word that fits beside the picture on a 360px phone, at the size a name has there. */
const LONG_WORD = 9;
/** The same beside the bosses' badge, which is wider so its words can be read. */
const LONG_WORD_BY_BADGE = 7;

/** The top of a detail page: the picture, the name, and what there is to know and do. */
export function Entity({ art, frame, name, meta, children }: EntityProps) {
  const longest = frame === "none" ? LONG_WORD_BY_BADGE : LONG_WORD;
  const long = name.split(/[\s-]+/).some((word) => word.length > longest);
  return (
    <section className="entity">
      <div className="entity__art" data-frame={frame}>{art}</div>
      <header className="entity__head">
        <h1 className="entity__name" data-long={long || undefined}>{name}</h1>
        {meta && <div className="entity__meta">{meta}</div>}
      </header>
      <div className="entity__body">{children}</div>
    </section>
  );
}

/** One row of a detail page's facts: the label at the left, the value at the right. */
export function FactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="facts__row">
      <dt className="facts__label">{label}</dt>
      <dd className="facts__value">{children}</dd>
    </div>
  );
}

/** Links in a row of facts: "Tarot Cloth, Blank Card". */
export function LinkList({ links }: { links: readonly { to: string; label: string }[] }) {
  return (
    <>
      {links.map(({ to, label }, index) => (
        <Fragment key={to}>
          {index > 0 && ", "}
          <Link className="text-link" to={to}>
            {label}
          </Link>
        </Fragment>
      ))}
    </>
  );
}

/**
 * "Works with: Cards and runes", on the page of an item or trinket that a card's or pill's own lines name
 * (dev plans/contracts/cards-runes-pills-pages.md). Nothing on any other.
 */
export function WorksWithRow({ kind, id }: { kind: "item" | "trinket"; id: number }) {
  const lists = pocketLists(kind, id, gameData);
  if (lists.length === 0) return null;
  const links = lists.map((list) => ({ to: `/${list}`, label: pagesJson.copy[`${list}Link`] }));
  return (
    <FactRow label={pagesJson.facts.worksWith}>
      <LinkList links={links} />
    </FactRow>
  );
}

/**
 * A search box's text, filled from `?q=` in the address (an item page's pool links, a shared link). Typing does
 * not write the address back: Tag Manager counts history changes as page views (decision 0009), so each
 * letter would be one.
 */
export function useUrlSearch(): [string, (value: string) => void] {
  const [params] = useSearchParams();
  const fromUrl = params.get("q") ?? "";
  const [query, setQuery] = useState(fromUrl);
  const [seen, setSeen] = useState(fromUrl);
  if (fromUrl !== seen) {
    setSeen(fromUrl);
    setQuery(fromUrl);
  }
  return [query, setQuery];
}

interface SearchHintsProps {
  lead: string;
  hints: readonly string[];
  onPick: (hint: string) => void;
}

/** "Try angel room, devil deal or shop.": each a button that puts that search in the box. */
export function SearchHints({ lead, hints, onPick }: SearchHintsProps) {
  return (
    <p className="search-hints">
      {lead}{" "}
      {hints.map((hint, index) => (
        <Fragment key={hint}>
          {index > 0 && (index === hints.length - 1 ? " or " : ", ")}
          <button type="button" className="text-link" onClick={() => onPick(hint)}>
            {hint}
          </button>
        </Fragment>
      ))}
      .
    </p>
  );
}

interface ToggleGroupProps<T extends string | number> {
  label: string;
  options: { value: T; label: string }[];
  selected: ReadonlySet<T>;
  onToggle: (value: T) => void;
}

/** A row of on/off filters. None pressed means "everything". */
export function ToggleGroup<T extends string | number>({ label, options, selected, onToggle }: ToggleGroupProps<T>) {
  return (
    <div className="toggle-group" role="group" aria-label={label}>
      <span className="eyebrow" aria-hidden="true">
        {label}
      </span>
      <div className="segmented">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="segmented__option"
            aria-pressed={selected.has(option.value)}
            onClick={() => onToggle(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set);
  if (!next.delete(value)) next.add(value);
  return next;
}
