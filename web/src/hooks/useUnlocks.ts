import { useCallback, useSyncExternalStore } from "react";
import { gameData } from "../engine/data";
import { writeStored } from "./storage";

/**
 * The visitor's unlock checklist (dev plans/contracts/unlock-checklist.md): the achievements they have ticked,
 * kept in this browser only. One store for the whole page, so a tick on an item's page and the builder's
 * "Locked" marks always agree, and other tabs follow through the `storage` event.
 */
export const UNLOCKS_KEY = "isaac-toys:unlocks:v1";

/** Achievement ids the roster knows, once each, in order. Storage can hold anything: never trust it. */
export function sanitizeUnlocks(raw: unknown, known: ReadonlyMap<number, unknown> = gameData.achievementById): number[] {
  if (!Array.isArray(raw)) return [];
  const ids = raw.filter((id): id is number => typeof id === "number" && known.has(id));
  return [...new Set(ids)].sort((a, b) => a - b);
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(UNLOCKS_KEY);
  } catch {
    return null;
  }
}

const EMPTY: ReadonlySet<number> = new Set();

function parse(raw: string | null): ReadonlySet<number> {
  try {
    return new Set(sanitizeUnlocks(raw === null ? [] : JSON.parse(raw)));
  } catch {
    return EMPTY;
  }
}

/**
 * `have` is what the page shows; `seen` is what storage held when it was last read or written. Only a change
 * in storage (another tab, a clear) replaces `have`, so when storage is full or blocked the visitor's ticks
 * still work for this visit, just unsaved (Codex on PR #31).
 */
let cached: { seen: string | null; have: ReadonlySet<number> } = { seen: null, have: EMPTY };

/** The same set until something changes: React compares snapshots by identity. */
function snapshot(): ReadonlySet<number> {
  const raw = readRaw();
  if (raw !== cached.seen) cached = { seen: raw, have: parse(raw) };
  return cached.have;
}

const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent): void {
  if (event.key === UNLOCKS_KEY || event.key === null) notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function save(ids: Iterable<number>): void {
  const have = sanitizeUnlocks([...ids]);
  writeStored(UNLOCKS_KEY, have);
  cached = { seen: readRaw(), have: new Set(have) };
  notify();
}

export interface Unlocks {
  have: ReadonlySet<number>;
  /** True once anything is ticked: until then nothing is marked locked anywhere. */
  started: boolean;
  toggle: (id: number) => void;
  setAll: (ids: number[]) => void;
}

export function useUnlocks(): Unlocks {
  const have = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const toggle = useCallback((id: number) => {
    const next = new Set(snapshot());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    save(next);
  }, []);
  const setAll = useCallback((ids: number[]) => save(ids), []);
  return { have, started: have.size > 0, toggle, setAll };
}
