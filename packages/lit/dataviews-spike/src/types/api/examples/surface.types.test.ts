/**
 * What the surface accepts beside what it refuses. Checked by `tsc`, never
 * run. Each refusal is one a type computes and its description promises.
 */

import {
  createColumns,
  type DataTableColumn,
  type DataViews,
  DataViewsController,
  type DataViewsProps,
  DataViewsResetController,
  type DataViewsTable,
  observe,
} from "@canonical/dataviews-lit";
import { html, type ReactiveElement } from "lit";
import { map } from "lit/directives/map.js";
import {
  createMachinesProvider,
  type Machine,
  machineCollection,
} from "./machines.js";

declare const host: ReactiveElement;
declare const root: DataViews;
declare const table: DataViewsTable;

/* A column names a field of its collection. */
export const known = createColumns({
  collection: machineCollection,
  columns: [{ field: "hostname" }],
});
export const unknownField = createColumns({
  collection: machineCollection,
  // @ts-expect-error: the collection has no field "hostnme"
  columns: [{ field: "hostnme" }],
});

/* A cell's value has its field's type. */
export const typedValue = createColumns({
  collection: machineCollection,
  columns: [{ field: "cores", cell: ({ value }) => value.toFixed(0) }],
});
export const wrongValue = createColumns({
  collection: machineCollection,
  // @ts-expect-error: "hostname" is text, which has no toFixed
  columns: [{ field: "hostname", cell: ({ value }) => value.toFixed(0) }],
});

/* A cell returns what Lit draws. Lit alone would print "[object Object]". */
export const drawn = createColumns({
  collection: machineCollection,
  columns: [
    { field: "status", cell: ({ record }) => html`<b>${record.status}</b>` },
  ],
});
export const recordReturned = createColumns({
  collection: machineCollection,
  // @ts-expect-error: a record is nothing Lit draws
  columns: [{ field: "status", cell: ({ record }) => record }],
});

/* Lit's own helpers, nothing at all, and the row's selection are drawn. */
export const drawnByHelpers = createColumns({
  collection: machineCollection,
  columns: [
    {
      field: "status",
      cell: ({ value }) =>
        value === "broken" ? html`<b>${value}</b>` : undefined,
    },
    {
      id: "letters",
      header: "Letters",
      cell: ({ record }) => map(record.hostname, (one) => html`<i>${one}</i>`),
    },
    {
      id: "mark",
      header: "Selected",
      cell: ({ selected }) => observe(selected, (is) => (is ? "yes" : "no")),
    },
  ],
});
export const falsePrinted = createColumns({
  collection: machineCollection,
  columns: [
    {
      field: "status",
      // @ts-expect-error: Lit prints "false"
      cell: ({ value }) => value === "broken" && html`<b>${value}</b>`,
    },
  ],
});

/* A column over no field brings its own id, header and cell. */
export const extra = createColumns({
  collection: machineCollection,
  columns: [{ id: "menu", header: "Actions", cell: () => html`<b>…</b>` }],
});
export const extraWithoutCell = createColumns({
  collection: machineCollection,
  // @ts-expect-error: no field, so the cell and the header are required
  columns: [{ id: "menu" }],
});

/* A table takes columns checked against a collection, and no plain list. */
table.columns = known;
declare const plain: readonly DataTableColumn<Machine>[];
// @ts-expect-error: a plain list was never compared with a collection
table.columns = plain;

/* A root takes a provider over any collection. */
root.provider = createMachinesProvider([]);

/* The scope is typed by the collection it is read with. */
const { scope } = new DataViewsController(host, machineCollection);
export const contains = scope?.filters.hostname.contains.edit("web");
// @ts-expect-error: a text field has no "between"
export const illegalOperator = scope?.filters.hostname.between;
// @ts-expect-error: the collection has no field "region"
export const illegalField = scope?.filters.region;

/* Elements are typed by tag, once their entry is imported. */
export const byTag: DataViewsTable | null = document.querySelector(
  "ds-data-views-table",
);

/* A wrapper names only the properties it sets, and a table may lack columns. */
export const wrapper: DataViewsProps = {};
table.columns = undefined;

/* A reset's target may follow a property. */
declare const target: { query: string };
export const followed = new DataViewsResetController(
  host,
  () => scope?.store,
  () => ({ at: "query", to: { query: target.query } }),
);

/* Not refused: an element knows no record type, so this reads undefined. */
table.getRowLabel = (machine: { readonly nope: string }) => machine.nope;
