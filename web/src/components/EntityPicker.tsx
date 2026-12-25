import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { useNavigate } from "react-router";
import { gameData } from "../engine/data";
import { searchLines } from "../engine/details";
import { find, matchedFirst, parseQuery } from "../engine/search";
import type { PickupKind } from "../engine/synergy";
import { useDetails } from "../hooks/useDetails";
import { pageContent } from "../seo";
import { LockedTag, QualityPips, Tag } from "./Badges";
import { Icon } from "./Icon";
import { Sprite } from "./Sprite";
import { useIsLocked } from "./Unlocks";

interface Entry {
  kind: PickupKind;
  id: number;
  name: string;
  effect: string;
  /** The game's own lines, once their chunk has loaded: searched after the name and the short line. */
  lines?: readonly string[];
  quality?: number;
  type?: "active" | "passive";
  pools?: readonly string[];
  unlock?: number;
  weight: number;
}

const ENTRIES: Entry[] = [
  ...gameData.items.map((i) => ({
    kind: "item" as const,
    id: i.id,
    name: i.name,
    effect: i.effect,
    quality: i.quality,
    type: i.type,
    pools: i.pools,
    unlock: i.unlock,
    weight: i.quality + 1,
  })),
  ...gameData.trinkets.map((t) => ({
    kind: "trinket" as const,
    id: t.id,
    name: t.name,
    effect: t.effect,
    unlock: t.unlock,
    weight: 0,
  })),
];

/** A row's second line: what the game says, the line that answers the search first; else the short line. */
function rowLine(entry: Entry, text: string): string {
  return entry.lines?.length ? matchedFirst(text, entry.lines).join(" · ") : entry.effect;
}

export interface EntityPickerHandle {
  focus: () => void;
}

interface EntityPickerProps {
  label: string;
  placeholder: string;
  /** Already chosen, so left out of the results. */
  taken: { items: readonly number[]; trinkets: readonly number[] };
  onPick: (kind: PickupKind, id: number) => void;
  ref?: Ref<EntityPickerHandle>;
}

/**
 * Search box for items and trinkets, built to the ARIA combobox pattern:
 * type, arrow through the list, Enter to add, Escape to clear.
 */
export function EntityPicker({ label, placeholder, taken, onPick, ref }: EntityPickerProps) {
  const [query, setQuery] = useState("");
  // The game's lines are fetched at the first focus, not before: an untouched box costs nothing.
  const [asked, setAsked] = useState(false);
  const details = useDetails(asked);
  const entries = useMemo(
    () => (details ? ENTRIES.map((e) => ({ ...e, lines: searchLines(details, e.kind, e.id) })) : ENTRIES),
    [details],
  );
  const text = useMemo(() => parseQuery(query).text, [query]);
  const locked = useIsLocked();
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const navigate = useNavigate();

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }), []);

  const { results, total, filters } = useMemo(() => {
    const free = entries.filter((e) => !(e.kind === "item" ? taken.items : taken.trinkets).includes(e.id));
    return find(query, free, 8);
  }, [query, entries, taken.items, taken.trinkets]);
  // A room, quality or type in the search means every match is an item. When there are more than fit, the
  // last row links to the Items page, with its count: everything, what is already in the build included.
  const allItems = useMemo(
    () => (filters.length > 0 && total > results.length ? find(query, entries, 0).total : 0),
    [filters.length, total, results.length, query, entries],
  );
  const rows = results.length + (allItems > 0 ? 1 : 0);

  const showList = open && query.trim().length > 0;
  const activeIndex = Math.min(active, rows - 1);
  const current = results[activeIndex];
  const onSeeAll = allItems > 0 && activeIndex === results.length;
  const seeAll = () => navigate(`/items?${new URLSearchParams({ q: query.trim() })}`);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  const pick = (entry: Entry) => {
    onPick(entry.kind, entry.id);
    setQuery("");
    setActive(0);
    inputRef.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (rows === 0) return;
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((n) => (Math.min(n, rows - 1) + step + rows) % rows);
    } else if (event.key === "Enter") {
      if (showList && onSeeAll) {
        event.preventDefault();
        seeAll();
      } else if (showList && current) {
        event.preventDefault();
        pick(current);
      }
    } else if (event.key === "Escape") {
      if (query) {
        event.preventDefault();
        setQuery("");
      }
      setOpen(false);
    }
  };

  return (
    <div className="picker">
      <label className="visually-hidden" htmlFor={`${listId}-input`}>
        {label}
      </label>
      <div className="picker__field">
        <Icon name="search" />
        <input
          ref={inputRef}
          id={`${listId}-input`}
          className="picker__input"
          type="text"
          role="combobox"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={placeholder}
          value={query}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            !showList ? undefined : onSeeAll ? `${listId}-all` : current && `${listId}-${current.kind}-${current.id}`
          }
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            setAsked(true);
          }}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        <kbd className="picker__hint" aria-hidden="true">
          /
        </kbd>
      </div>
      <ul ref={listRef} id={listId} className="picker__list" role="listbox" aria-label={label} hidden={!showList}>
        {results.map((entry, index) => (
          <li
            key={`${entry.kind}-${entry.id}`}
            id={`${listId}-${entry.kind}-${entry.id}`}
            className="picker__option"
            role="option"
            aria-selected={!onSeeAll && entry === current}
            // Keep focus in the input: mousedown would blur it and close the list before the click lands.
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActive(index)}
            onClick={() => pick(entry)}
          >
            <Sprite kind={entry.kind} id={entry.id} />
            <span className="picker__text">
              <span className="picker__name">{entry.name}</span>
              {rowLine(entry, text) && <span className="picker__effect">{rowLine(entry, text)}</span>}
            </span>
            {locked(entry.unlock) && <LockedTag>{pageContent.copy.lockedTag}</LockedTag>}
            {entry.kind === "item" ? <QualityPips quality={entry.quality ?? 0} /> : <Tag>Trinket</Tag>}
          </li>
        ))}
        {allItems > 0 && (
          <li
            id={`${listId}-all`}
            className="picker__all"
            role="option"
            aria-selected={onSeeAll}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActive(results.length)}
            onClick={seeAll}
          >
            See all {allItems} on the Items page
            <Icon name="arrow" />
          </li>
        )}
        {results.length === 0 && query.trim() && (
          <li className="picker__empty" role="option" aria-selected="false" aria-disabled="true">
            {filters.length > 0
              ? `Nothing matches “${query.trim()}”.`
              : `Nothing called “${query.trim()}”. Check the spelling, or browse all items.`}
          </li>
        )}
      </ul>
      <p className="visually-hidden" role="status">
        {showList ? `${total} result${total === 1 ? "" : "s"}` : ""}
      </p>
    </div>
  );
}
