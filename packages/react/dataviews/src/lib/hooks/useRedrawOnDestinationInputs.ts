import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { watchDestinations } from "@canonical/dataviews-core/bindings";
import { useMemo, useSyncExternalStore } from "react";
import type {
  UseRedrawOnDestinationInputsProps,
  UseRedrawOnDestinationInputsResult,
} from "./types.js";

/**
 * Redraw when the saved view open beside the query, or the navigation's
 * other parameters, move: either can move without the query, and the
 * destinations a render spells read both.
 *
 * @note Impure: subscribes to the open view and the navigation while mounted.
 */
export default function useRedrawOnDestinationInputs<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  ...[provider]: UseRedrawOnDestinationInputsProps<TFields, TRow>
): UseRedrawOnDestinationInputsResult {
  const destinations = useMemo(() => watchDestinations(provider), [provider]);
  useSyncExternalStore(
    destinations.subscribe,
    destinations.get,
    destinations.get,
  );
  return undefined;
}
