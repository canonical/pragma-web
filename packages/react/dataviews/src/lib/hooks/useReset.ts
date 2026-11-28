import type { RowRecord } from "@canonical/dataviews-core";
import type { UseResetProps, UseResetResult } from "./types.js";

/**
 * Read whether a reset would change anything, with the reset and where it
 * leads without scripts. Declared for its tests; it throws.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function useReset<TRow extends object = RowRecord>(
  ..._props: UseResetProps<TRow>
): UseResetResult {
  throw new Error("useReset is declared, not built yet.");
}
