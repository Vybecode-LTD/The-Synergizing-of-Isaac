import { useEffect, useState, useSyncExternalStore } from "react";
import { type Details, loadDetails, readPageDetails } from "../engine/details";

let loaded: Details | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const current = (): Details | null => loaded;

function request(): void {
  loadDetails()
    .then((found) => {
      loaded = found;
      for (const listener of listeners) listener();
    })
    .catch(() => {
      // Offline before the chunk was ever stored: the rest of the page stands without it.
    });
}

/**
 * The game's own descriptions. Until their chunk has arrived this is what the server sent with the page:
 * that page's own lines and no other's, or null (and null for good when the chunk can't be fetched: a page
 * then simply has no "What the game says"). Every page after the first gets them all at once.
 *
 * The chunk is fetched only once something wants it (dev plans/contracts/game-lines-and-lookups.md): a
 * search box asks at its first focus and a list at its first letter, so an empty builder loads no more
 * than it did. Whoever asks, everything that reads the details has them when they arrive.
 */
export function useDetails(wanted = true): Details | null {
  const all = useSyncExternalStore(subscribe, current, current);
  const [own] = useState<Details | null>(() => (loaded ? null : readPageDetails()));
  useEffect(() => {
    if (wanted && !loaded) request();
  }, [wanted]);
  return all ?? own;
}

/** For tests: forget what was loaded, so each starts as a first visit. */
export function resetDetails(): void {
  loaded = null;
}
