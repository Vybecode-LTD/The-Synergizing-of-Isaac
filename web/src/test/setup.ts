import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// The build's own tests (scripts/offline.test.ts, scripts/sw.test.ts) run in Node, with no DOM at all.
const dom = typeof window !== "undefined" && typeof document !== "undefined";

afterEach(() => {
  if (!dom) return;
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

if (dom) {
  // jsdom has no <dialog> behaviour; give it the two methods the app calls.
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }

  // jsdom does not lay anything out, so there is nothing to scroll to.
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }

  // jsdom logs "not implemented" for scrolling; the app only scrolls to the top on a new page.
  window.scrollTo = () => {};
}
