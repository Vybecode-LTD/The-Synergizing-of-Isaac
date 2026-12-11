import { describe, expect, it, vi } from "vitest";
import { registerOffline } from "./register";

function fakes(register = vi.fn(async () => ({}))) {
  const listeners: Record<string, () => void> = {};
  const win = { addEventListener: vi.fn((type: string, fn: () => void) => void (listeners[type] = fn)) };
  const nav = { serviceWorker: { register } } as unknown as Navigator;
  return { win, nav, register, load: () => listeners.load?.() };
}

describe("registerOffline", () => {
  it("starts /sw.js once the page has loaded, in a production build", () => {
    const f = fakes();
    registerOffline(f.nav, true, f.win);
    expect(f.register).not.toHaveBeenCalled();
    f.load();
    expect(f.register).toHaveBeenCalledWith("/sw.js");
  });

  it("does nothing in development or where the browser has no service workers", () => {
    const f = fakes();
    registerOffline(f.nav, false, f.win);
    registerOffline({} as Navigator, true, f.win);
    f.load();
    expect(f.register).not.toHaveBeenCalled();
    expect(f.win.addEventListener).not.toHaveBeenCalled();
  });

  it("only warns when the worker can't start: the site works without it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const f = fakes(vi.fn(async () => Promise.reject(new Error("blocked"))));
    registerOffline(f.nav, true, f.win);
    f.load();
    await vi.waitFor(() => expect(warn).toHaveBeenCalledWith("The offline worker could not start:", expect.any(Error)));
  });
});
