import { type Guides, loadGuides, readPageGuides } from "../engine/guides";
import { onDemand } from "./onDemand";

const guides = onDemand<Guides>(() => loadGuides(), readPageGuides);

/**
 * What every room, boss and challenge page says. Until the chunk has arrived, the part the server sent with this
 * page: that page's guide alone, under its own name, so another page finds nothing in it and waits.
 */
export const useGuides = guides.useOnDemand;

/** For tests: forget what was loaded, so each starts as a first visit. */
export const resetGuides = guides.reset;
