import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UNLOCKS_KEY, sanitizeUnlocks, useUnlocks } from "./useUnlocks";

// dev plans/contracts/unlock-checklist.md
const stored = () => JSON.parse(localStorage.getItem(UNLOCKS_KEY) ?? "null") as unknown;

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("sanitizeUnlocks", () => {
  it("keeps known achievement ids once each, in order, and drops anything else", () => {
    expect(sanitizeUnlocks([29, 1, 29, "6", 99999, 6.5, null, 641])).toEqual([1, 29, 641]);
    expect(sanitizeUnlocks({ 1: true })).toEqual([]);
    expect(sanitizeUnlocks(null)).toEqual([]);
  });
});

describe("useUnlocks", () => {
  it("starts empty and not started, so nothing is marked locked yet", () => {
    const { result } = renderHook(() => useUnlocks());
    expect(result.current.have.size).toBe(0);
    expect(result.current.started).toBe(false);
  });

  it("reads what was saved, ignoring junk, and survives storage that isn't JSON", () => {
    localStorage.setItem(UNLOCKS_KEY, JSON.stringify([6, "x", 6, 99999]));
    expect([...renderHook(() => useUnlocks()).result.current.have]).toEqual([6]);
    localStorage.setItem(UNLOCKS_KEY, "{not json");
    expect(renderHook(() => useUnlocks()).result.current.have.size).toBe(0);
  });

  it("ticks and unticks, and saves each change", () => {
    const { result } = renderHook(() => useUnlocks());
    act(() => result.current.toggle(29));
    expect(result.current.have.has(29)).toBe(true);
    expect(result.current.started).toBe(true);
    expect(stored()).toEqual([29]);
    act(() => result.current.toggle(29));
    expect(result.current.have.has(29)).toBe(false);
    expect(result.current.started).toBe(false);
    expect(stored()).toEqual([]);
  });

  it("sets all at once, and clears", () => {
    const { result } = renderHook(() => useUnlocks());
    act(() => result.current.setAll([6, 1, 6]));
    expect([...result.current.have]).toEqual([1, 6]);
    act(() => result.current.setAll([]));
    expect(result.current.started).toBe(false);
  });

  it("is one store: a tick in one place shows at once in another", () => {
    function Probe({ id }: { id: number }) {
      const { have, toggle } = useUnlocks();
      return (
        <button type="button" onClick={() => toggle(id)}>
          {have.has(id) ? "ticked" : "unticked"}
        </button>
      );
    }
    render(
      <>
        <Probe id={6} />
        <Probe id={6} />
      </>,
    );
    act(() => screen.getAllByRole("button")[0]!.click());
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["ticked", "ticked"]);
  });

  it("follows a change made in another tab", () => {
    const { result } = renderHook(() => useUnlocks());
    act(() => {
      localStorage.setItem(UNLOCKS_KEY, JSON.stringify([1, 2]));
      window.dispatchEvent(new StorageEvent("storage", { key: UNLOCKS_KEY }));
    });
    expect([...result.current.have]).toEqual([1, 2]);
    // Another key changing is none of its business, and a cleared storage empties it.
    act(() => {
      localStorage.clear();
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(result.current.have.size).toBe(0);
  });

  // Codex on PR #31: a refused write used to undo the tick, so with storage full or blocked nothing could be ticked.
  it("keeps ticks for this visit when storage is full, and another tab's save still wins", () => {
    localStorage.setItem(UNLOCKS_KEY, JSON.stringify([1]));
    const { result } = renderHook(() => useUnlocks());
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    try {
      act(() => result.current.toggle(29));
      expect([...result.current.have]).toEqual([1, 29]);
      act(() => result.current.setAll([6, 29]));
      expect([...result.current.have]).toEqual([6, 29]);
      expect(stored()).toEqual([1]);
    } finally {
      full.mockRestore();
    }
    act(() => {
      localStorage.setItem(UNLOCKS_KEY, JSON.stringify([2]));
      window.dispatchEvent(new StorageEvent("storage", { key: UNLOCKS_KEY }));
    });
    expect([...result.current.have]).toEqual([2]);
  });

  it("works for the visit when storage is blocked outright", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    const read = vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    const { result } = renderHook(() => useUnlocks());
    try {
      act(() => result.current.toggle(29));
      expect(result.current.have.has(29)).toBe(true);
      expect(result.current.started).toBe(true);
    } finally {
      read.mockRestore();
      write.mockRestore();
      // The ticks live in the module for the visit: clear them so the next test starts empty.
      act(() => result.current.setAll([]));
    }
  });
});
