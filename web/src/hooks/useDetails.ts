import { type Details, loadDetails, readPageDetails } from "../engine/details";
import { onDemand } from "./onDemand";

const details = onDemand<Details>(() => loadDetails(), readPageDetails);

/**
 * The game's own descriptions. Until their chunk has arrived this is what the server sent with the page:
 * that page's own lines and no other's, or null (and null for good when the chunk can't be fetched: a page
 * then simply has no "What the game says"). Every page after the first gets them all at once.
 *
 * The chunk is fetched only once something wants it (dev plans/contracts/game-lines-and-lookups.md): a
 * search box asks at its first focus and a list at its first letter, so an empty builder loads no more
 * than it did.
 */
export function useDetails(wanted = true): Details | null {
  return details.useOnDemand(wanted).value;
}

/** For tests: forget what was loaded, so each starts as a first visit. */
export const resetDetails = details.reset;
