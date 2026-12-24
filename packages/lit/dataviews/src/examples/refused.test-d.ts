/**
 * What the surface accepts beside what it refuses. Checked by `tsc`, never
 * run.
 */

import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  createColumns,
  type DataTableColumn,
  type DataViews,
  DataViewsController,
  type DataViewsQueryBarProps,
  DataViewsResetController,
  type DataViewsTable,
  DataViewsValueController,
  observe,
} from "@canonical/dataviews-lit";
import "@canonical/dataviews-lit/DataViewsSearch";
import "@canonical/dataviews-lit/DataViewsTable";
import { html, type ReactiveElement } from "lit";
import { map } from "lit/directives/map.js";
import {
  createMachinesProvider,
  type Machine,
  machineCollection,
} from "./machines.js";
import { createMachinesSource } from "./source.js";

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

export const extraValue = createColumns({
  collection: machineCollection,
  columns: [
    {
      id: "menu",
      header: "Actions",
      // @ts-expect-error: a column over no field hands its cell no value
      cell: ({ value }) => value.length,
    },
  ],
});

/* A table takes any list `createColumns` returned, and no list but one. */
table.columns = known;
declare const plain: readonly DataTableColumn<Machine>[];
// @ts-expect-error: a list written by hand was compared with no collection
table.columns = plain;

/* Elements hold a provider over any collection, with no cast, and no copy. */
const provider = createMachinesProvider([]);
root.provider = provider;
table.provider = provider;
const users = createCollection({
  identify: (user: { readonly login: string }) => user.login,
  fields: [{ field: "login", kind: "text" }],
});
root.provider = createDataViewsProvider({
  collection: users,
  source: createArraySource({ collection: users, rows: [] }),
});
// @ts-expect-error: a store alone is no provider
root.provider = { store: provider.store };

/* The scope is typed by the collection it is read with, with no cast. */
const { scope } = new DataViewsController(host, machineCollection);
export const hostnames: readonly string[] | undefined =
  scope?.store.result.state
    .get()
    .rows.entries.map(({ record }) => record.hostname);
scope?.filters.hostname.contains.edit("web");
// @ts-expect-error: a text field has no such operator
scope?.filters.hostname.gte;
// @ts-expect-error: the collection has no field "region"
scope?.filters.region;

/* The value read is the channel's, or what `select` makes of it. */
const size = new DataViewsValueController(
  host,
  () => scope?.store.selection.state,
  { select: ({ ids }) => ids.size },
);
export const selected: number | undefined = size.value;
// @ts-expect-error: undefined while there is no channel
export const always: number = size.value;

/*
 * A tag is typed by its entry, imported above, and an element made by hand is
 * checked. What a tag is without its entry is in `unregistered/tags.ts`.
 */
export const byTag: DataViewsTable | null = document.querySelector(
  "ds-data-views-table",
);
const search = document.createElement("ds-data-views-search");
search.placeholder = "Find";
// @ts-expect-error: the search's value is the query's
search.value = "node";

/* Undefined says "not yet", or leaves an option out. */
root.provider = undefined;
table.columns = undefined;
export const unset: DataViewsQueryBarProps = {
  label: undefined,
  presets: undefined,
  quickFilters: undefined,
};

/* What a reset returns may follow a property. */
declare const target: { readonly query: string };
new DataViewsResetController(
  host,
  () => scope?.store,
  () => ({ at: "query", to: { query: target.query } }),
);
new DataViewsResetController(
  host,
  // @ts-expect-error: a part of a store has no address to follow
  () => provider && { query: provider.store.query },
);
/* A copy of a store has every member, so only the run refuses it. */
new DataViewsResetController(host, () => provider && { ...provider.store });

/* A source says what it already holds. */
createDataViewsProvider({
  collection: machineCollection,
  source: createMachinesSource(),
});
const { readDelivery: _, ...silent } = createMachinesSource();
createDataViewsProvider({
  collection: machineCollection,
  // @ts-expect-error: a source that holds nothing says so: `() => null`
  source: silent,
});

/*
 * Not refused, since a template takes any value for any property, and an
 * element knows no record type. The table throws over the first two when it
 * draws; the third reads undefined.
 */
export const unchecked = html`<ds-data-views-table
  .columns=${5}
  label="Machines"
></ds-data-views-table>`;
export const settingsWithoutId = html`<ds-data-views-table
  .columns=${known}
  label="Machines"
  settings
></ds-data-views-table>`;
table.getRowLabel = (machine: { readonly nope: string }) => machine.nope;

/*
 * Not refused either, since a class cannot refuse a type parameter: a result
 * type written by hand, with no `select`. The value is the whole selection,
 * whatever the parameter says.
 */
export const posed = new DataViewsValueController<
  { readonly ids: ReadonlySet<string> },
  number
>(host, () => provider.store.selection.state);
