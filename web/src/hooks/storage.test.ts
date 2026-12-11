import { afterEach, describe, expect, it, vi } from "vitest";
import { readStored, writeStored } from "./storage";

afterEach(() => vi.restoreAllMocks());

describe("storage", () => {
  it("keeps a value across visits by default, and for the tab alone when asked", () => {
    writeStored("k", { a: 1 });
    writeStored("s", [2], true);
    expect(localStorage.getItem("k")).toBe('{"a":1}');
    expect(localStorage.getItem("s")).toBeNull();
    expect(sessionStorage.getItem("s")).toBe("[2]");
    expect(readStored("s", null, true)).toEqual([2]);
    expect(readStored("s", "none")).toBe("none");
  });

  it("falls back when storage is blocked or holds something unreadable", () => {
    sessionStorage.setItem("bad", "{not json");
    expect(readStored("bad", [], true)).toEqual([]);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => writeStored("k", 1, true)).not.toThrow();
  });
});
