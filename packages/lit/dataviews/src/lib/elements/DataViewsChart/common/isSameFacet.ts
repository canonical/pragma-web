import type { Facet } from "@canonical/dataviews-core";
import { areFieldFacetsEqual } from "@canonical/dataviews-core/bindings";

/**
 * Say whether one field's facet still claims what it claimed: the same
 * values and counts, or the same ends. A source mints a fresh facet for
 * every request, so a chart that held its facet by identity alone would
 * redraw whenever another field's facet moved.
 *
 * @param a - A facet; null while the source has not answered, and undefined
 * where it answered without one.
 * @param b - Another.
 * @returns Whether they claim the same. Null and undefined each claim the
 * same as themselves and nothing else.
 *
 * @experimental Private to the prototype chart, and may change with it.
 */
export default function isSameFacet(
  a: Facet | null | undefined,
  b: Facet | null | undefined,
): boolean {
  if (a === b) {
    return true;
  }
  if (a === null || a === undefined || b === null || b === undefined) {
    return false;
  }
  return areFieldFacetsEqual(a, b);
}
