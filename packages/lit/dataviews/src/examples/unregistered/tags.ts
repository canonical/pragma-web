/**
 * What a tag is while its element's entry is not imported. Checked by `tsc` in
 * a program of its own, which holds this file and the package's root only:
 * the package's own program holds every entry, and so types every tag.
 */

import { createColumns, type DataViewsTable } from "@canonical/dataviews-lit";
import { machineCollection } from "../machines.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "hostname" }],
});

/* The root gives the class as a type, and registers nothing. */
declare const known: DataViewsTable;
known.columns = columns;

/* A tag whose entry is not imported is a plain element, as in the browser. */
const table = document.createElement("ds-data-views-table");
// @ts-expect-error: no entry was imported, so the tag is an unknown element
table.columns = columns;
export const found: HTMLElement | null = document.querySelector(
  "ds-data-views-table",
);
// @ts-expect-error: nor does a query know the element behind the tag
found?.label;
