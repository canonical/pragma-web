import type { RowRecord } from "@canonical/dataviews-core";
import { type ReactElement, useSyncExternalStore } from "react";
import { useReset } from "../../../../lib/hooks/index.js";
import type { StartOverProps } from "./types.js";

const subscribeToNothing = (): (() => void) => () => {};

/**
 * A reset of the whole collection: a link to where it lands until scripts
 * run, then a button. The button keeps its place, and the focus on it, while
 * there is nothing to reset.
 *
 * @experimental Pre-release: a cookbook example, not exported from the
 * package.
 */
export default function StartOver<TRow extends object = RowRecord>({
  store,
}: StartOverProps<TRow>): ReactElement {
  const { resettable, reset, href } = useReset(store);
  // False on the server and in the first client render, which must match it.
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  if (!hydrated && resettable && href !== null) {
    return <a href={href}>Start over</a>;
  }
  return (
    <button
      type="button"
      disabled={!hydrated}
      aria-disabled={!resettable}
      onClick={resettable ? reset : undefined}
    >
      Start over
    </button>
  );
}
