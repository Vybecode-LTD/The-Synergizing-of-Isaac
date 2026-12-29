import { loadStrategies, readPageStrategies, type Strategies } from "../engine/strategies";
import { onDemand } from "./onDemand";

const strategies = onDemand<Strategies>(() => loadStrategies(), readPageStrategies);

/**
 * How to play every character and beat every path. Until the chunk has arrived, the part the server sent with
 * this page. The part is read once, as a component mounts, so a page is mounted afresh for each address
 * (`key` in StrategyPages): one page's part must never be painted on another.
 */
export const useStrategies = strategies.useOnDemand;

/** For tests: forget what was loaded, so each starts as a first visit. */
export const resetStrategies = strategies.reset;
