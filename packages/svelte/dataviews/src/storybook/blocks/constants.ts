/** The suggestions a query input's stories list: fields, then ranges. */
export const FIELDS = [
  { id: "status", label: "status", hint: "6 values", group: "fields" },
  { id: "pool", label: "pool", hint: "3 values", group: "fields" },
  { id: "owner", label: "owner", disabled: true, group: "fields" },
  { id: "tags", label: "tags", current: true, group: "fields" },
  { id: "cpu", label: "≥ cpu", name: "at least cpu", group: "ranges" },
];

/** The clause a query input's story starts on: a status. */
export const DEPLOYED = "status=deployed";

/** A status, and a pool beside it. */
export const DEPLOYED_AND_GPU = "status=deployed&pool=gpu";

/** Enough clauses to overflow a field just wider than the narrow form. */
export const MANY =
  "status=deployed&status=ready&status=commissioning&pool=gpu&pool=storage&owner=alice&owner=bob&status__isNone=broken&pool__isNone=default";

/** The statuses the word stories filter by, each with its count. */
export const STATUSES = [
  { value: "deployed", count: "12" },
  { value: "ready", count: "4" },
  { value: "broken", count: "1" },
];

/** The tags the word stories filter by. */
export const TAGS = ["ex-gpu", "ex-nvme", "ex-ssd"];

/** The statuses a filter button's stories tick, each with its count. */
export const COUNTED_STATUSES = [
  { value: "deployed", count: 12 },
  { value: "ready", count: 4 },
  { value: "commissioning", count: 2 },
  { value: "broken", count: 1 },
];

/** A wrapping row of examples. */
export const ROW =
  "display: flex; flex-wrap: wrap; align-items: center; gap: var(--dimension-200)";

/** A wrapping row of examples, each standing at the row's top. */
export const TOP_ROW =
  "display: flex; flex-wrap: wrap; align-items: start; gap: var(--dimension-200)";

/** A column of examples. */
export const COLUMN =
  "display: flex; flex-direction: column; align-items: flex-start; gap: var(--dimension-200)";
