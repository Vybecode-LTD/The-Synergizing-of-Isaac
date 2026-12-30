import { loadMods, type ModTexts, readPageMods } from "../engine/mods";
import { onDemand } from "./onDemand";

const mods = onDemand<ModTexts>(() => loadMods(), readPageMods);

/**
 * What every mod's page says. Until the chunk has arrived, the part the server sent with this page: that mod's
 * text alone, under its own name, so another page finds nothing in it and waits.
 */
export const useMods = mods.useOnDemand;

/** For tests: forget what was loaded, so each starts as a first visit. */
export const resetMods = mods.reset;
