import { useEffect, useState, useSyncExternalStore } from "react";

/** What a page has of a file that loads on demand. */
export interface OnDemand<T> {
  /**
   * The whole file once it has arrived. Until then, what the server sent with this page (that page's own
   * part and no other's), or null.
   */
  value: T | null;
  /** The file could not be fetched: offline, before it was ever stored. The next page to ask tries again. */
  failed: boolean;
}

/**
 * A data file the app loads in a chunk of its own once something asks for it: details.json (dev
 * plans/contracts/game-descriptions.md), strategies.json (strategies.md), guides.json (guides.md) and mods.json
 * (mods.md). Whoever asks, everything that reads the file has it when it arrives.
 */
export function onDemand<T>(load: () => Promise<T>, readOwn: () => T | null) {
  const nothing: OnDemand<T> = { value: null, failed: false };
  let state = nothing;
  const listeners = new Set<() => void>();

  function set(next: OnDemand<T>): void {
    state = next;
    for (const listener of listeners) listener();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  const current = (): OnDemand<T> => state;

  function useOnDemand(wanted = true): OnDemand<T> {
    const { value, failed } = useSyncExternalStore(subscribe, current, current);
    const [own] = useState<T | null>(() => (value ? null : readOwn()));
    useEffect(() => {
      if (!wanted || state.value) return;
      load().then(
        (found) => set({ value: found, failed: false }),
        () => set({ value: null, failed: true }),
      );
    }, [wanted]);
    return { value: value ?? own, failed };
  }

  /** For tests: forget what was loaded, so each starts as a first visit. */
  function reset(): void {
    state = nothing;
  }

  return { useOnDemand, reset };
}
