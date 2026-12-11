/**
 * Starts the offline worker (dev plans/contracts/offline-app.md): only in a production build, where the
 * browser has service workers, and after the page has loaded so it never competes with the first paint.
 */
export function registerOffline(
  nav: Pick<Navigator, "serviceWorker"> | Navigator = navigator,
  production: boolean = import.meta.env.PROD,
  win: Pick<Window, "addEventListener"> = window,
): void {
  if (!production || !("serviceWorker" in nav)) return;
  win.addEventListener("load", () => {
    nav.serviceWorker.register("/sw.js").catch((error: unknown) => {
      // Offline use is a bonus: the site works without it.
      console.warn("The offline worker could not start:", error);
    });
  });
}
