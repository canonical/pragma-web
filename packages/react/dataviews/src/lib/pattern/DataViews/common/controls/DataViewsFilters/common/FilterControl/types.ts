import type { FiltersControl } from "@canonical/dataviews-core/bindings";
import type { FilterControlProps } from "../types.js";

/** Props of one control of the filters, whatever its field's kind. */
export type FilterControlOfKindProps = FilterControlProps<
  FiltersControl["kind"]
>;
