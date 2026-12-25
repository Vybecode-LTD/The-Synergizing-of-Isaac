import { useEffect, useState } from "react";
import { type Details, loadDetails, readPageDetails } from "../engine/details";

let loaded: Details | null = null;

/**
 * The game's own descriptions. Until their chunk has arrived this is what the server sent with the page:
 * that page's own lines and no other's, or null (and null for good when the chunk can't be fetched: a page
 * then simply has no "What the game says"). Every page after the first gets them all at once.
 */
export function useDetails(): Details | null {
  const [details, setDetails] = useState<Details | null>(() => loaded ?? readPageDetails());
  useEffect(() => {
    if (loaded) return;
    let live = true;
    loadDetails()
      .then((found) => {
        loaded = found;
        if (live) setDetails(found);
      })
      .catch(() => {
        // Offline before the chunk was ever stored: the rest of the page stands without it.
      });
    return () => {
      live = false;
    };
  }, []);
  return details;
}

/** For tests: forget what was loaded, so each starts as a first visit. */
export function resetDetails(): void {
  loaded = null;
}
