/** The query bar stories' columns. */

import {
  barMachineCollection,
  pooledMachineCollection,
} from "@canonical/dataviews-core/testing";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { BAR_COLUMN_DECLARATIONS } from "./constants.js";

/** The bar machines' columns. */
export const BAR_COLUMNS = createColumns({
  collection: barMachineCollection,
  columns: BAR_COLUMN_DECLARATIONS,
});

/** The same columns over the pooled machines, as their table checks. */
export const POOLED_COLUMNS = createColumns({
  collection: pooledMachineCollection,
  columns: BAR_COLUMN_DECLARATIONS,
});
