import { useCallback } from "react";
import { Link } from "react-router";
import { isLocked } from "../engine/unlocks";
import { useUnlocks } from "../hooks/useUnlocks";
import { pageContent } from "../seo";

/**
 * The checklist's pieces outside `/unlocks` (dev plans/contracts/unlock-checklist.md): the tick box on item,
 * trinket and character pages, and the builder's "Locked" mark.
 */

/** "I have this unlocked", ticking the achievement that unlocks it, and the way to the whole checklist. */
export function UnlockToggle({ unlock }: { unlock: number | undefined }) {
  const { have, toggle } = useUnlocks();
  if (unlock === undefined) return null;
  return (
    <p className="unlock-toggle">
      <label className="unlock-toggle__check">
        <input className="unlock-box" type="checkbox" checked={have.has(unlock)} onChange={() => toggle(unlock)} />
        {pageContent.copy.unlockToggle}
      </label>
      <Link className="text-link" to={`/unlocks#achievement-${unlock}`}>
        {pageContent.copy.unlockSeeAll}
      </Link>
    </p>
  );
}

/** Whether a pickup or character is still locked, by the visitor's checklist. False until they start one. */
export function useIsLocked(): (unlock: number | undefined) => boolean {
  const { have, started } = useUnlocks();
  return useCallback((unlock: number | undefined) => isLocked(unlock, have, started), [have, started]);
}
