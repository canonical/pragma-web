import type {
  FilterHandle,
  PredicateOperator,
} from "@canonical/dataviews-core";
import type { DataViewsRoot } from "../DataViews/context.js";

/** The root's handle for one operator of one field. */
export default function findHandle<TApplied>(
  { handles }: DataViewsRoot,
  field: string,
  operator: PredicateOperator,
): FilterHandle<TApplied> {
  // Every operator of a kind has a handle; the map is keyed too widely to say.
  return (
    handles as Readonly<
      Record<string, Readonly<Record<string, FilterHandle<unknown>>>>
    >
  )[field]?.[operator] as FilterHandle<TApplied>;
}
