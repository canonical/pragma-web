/**
 * What the surface accepts beside what it refuses. Checked by `svelte-check`,
 * never run. A snippet's own refusals are in `RefusedCells.svelte`.
 */
import {
  createCollection,
  createDataViewsProvider,
  type DataViewsProvider,
  type LoadedAnswer,
  type Source,
} from "@canonical/dataviews-core";
import {
  createColumns,
  DataTableSettingsMenu,
  DataViews,
  DataViewsActionBar,
  DataViewsPagination,
  DataViewsQueryBar,
  DataViewsSearch,
  DataViewsTable,
  type DeclaredColumns,
  getDataViews,
  useDataViewsValue,
  useReset,
} from "@canonical/dataviews-svelte";
import {
  useKitNavigation,
  useLoadedSource,
} from "@canonical/dataviews-svelte/kit";
import { virtualizeRows } from "@canonical/dataviews-svelte/virtualization";
import type { ComponentInternals, Snippet } from "svelte";
import { columns } from "./columns.js";
import { type Machine, machines } from "./machines.js";
import { capabilities, createMachinesSource } from "./source.js";

type Provider = DataViewsProvider<
  (typeof machines)["schema"]["fields"],
  Machine
>;

declare const provider: Provider;
declare const loaded: LoadedAnswer<Machine>;
declare const internals: ComponentInternals;
declare const drawn: Snippet;

/* Columns: a field, an option and a heading are the collection's and the core's. */
createColumns({
  collection: machines,
  columns: [{ field: "name", sortable: true, id: undefined }],
});
createColumns({
  collection: machines,
  // @ts-expect-error: the collection has no field "nmae"
  columns: [{ field: "nmae" }],
});
createColumns({
  collection: machines,
  // @ts-expect-error: a column takes no "sortabel"
  columns: [{ field: "name", sortabel: true }],
});
createColumns({
  collection: machines,
  // @ts-expect-error: a column over no field needs a heading
  columns: [{ id: "act" }],
});

/* The scope is typed by the collection it is asked with, with no cast. */
const scope = getDataViews(machines);
export const names: readonly string[] = scope.rows.entries.map(
  ({ record }) => record.name,
);
scope.filters.name.contains.input = "node";
scope.filters["spec.cores"].gte.input = 4;
scope.filters.status.isAny.choices = ["failed"];
// @ts-expect-error: a text field has no such operator
scope.filters.name.gte;
// @ts-expect-error: options are chosen, not typed
scope.filters.status.isAny.input;
// @ts-expect-error: a machine is never "broken"
scope.filters.status.isAny.choices = ["broken"];
/* A filter says which condition it edits, and which others stand beside it. */
export const edited: number = scope.filters.name.contains.nth;
export const beside: readonly number[] = scope.filters.name.contains.others.map(
  (other) => other.nth,
);
// @ts-expect-error: the other conditions are read here, never written
scope.filters.name.contains.others = [];
// @ts-expect-error: a condition has operands, and no value of its own
scope.filters.status.isAny.others.map((other) => other.value);
// @ts-expect-error: the query is read here, and moved by the store's commands
scope.query.slice.search = "node";

/* The value read is the channel's, or what `select` makes of it. */
const readSelection = () => provider.store.selection.state;
export const size: { readonly current: number } = useDataViewsValue(
  readSelection,
  { select: ({ ids }) => ids.size },
);
// @ts-expect-error: without `select` the value is the whole selection
export const unselected: { readonly current: number } =
  useDataViewsValue(readSelection);

/* A reset takes the store, and may say what returns and where it lands. */
useReset(
  () => provider.store,
  () => ({ at: "query", to: { query: "?name=node" } }),
);

/* The table: a name, and a list `createColumns` returned. */
DataViewsTable(internals, { columns, label: "Machines" });
// @ts-expect-error: the table has no name
DataViewsTable(internals, { columns });
// @ts-expect-error: a list written by hand was compared with no collection
DataViewsTable(internals, { columns: [{ id: "name" }], label: "Machines" });
DataViewsTable(internals, {
  columns,
  label: "Machines",
  // @ts-expect-error: the name is the label's to give
  "aria-label": "Others",
});

/* Records agree between the table's columns, its provider and its callbacks. */
DataViewsTable(internals, {
  provider,
  columns,
  label: "Machines",
  getRowLabel: (machine) => machine.name,
  virtualization: virtualizeRows({ estimatedRowHeight: 32 }),
});
const users = createCollection({
  identify: (user: { readonly login: string }) => user.login,
  fields: [{ field: "login", kind: "text" }],
});
const userColumns = createColumns({
  collection: users,
  columns: [{ field: "login" }],
});
DataViewsTable(internals, {
  // @ts-expect-error: the columns are declared over users
  provider,
  columns: userColumns,
  label: "Machines",
});

/* Settings are kept under the table's id. */
DataViewsTable(internals, {
  columns,
  label: "M",
  id: "machines",
  settings: drawn,
});
// @ts-expect-error: settings without an id
DataViewsTable(internals, { columns, label: "M", settings: drawn });
DataTableSettingsMenu(internals, { class: "menu" });

/* Words come with a provider. Their names are the collection's own. */
const labels = { fields: { name: "Host" } };
DataViews(internals, { provider, labels });
DataViewsPagination(internals, { provider, messages: { search: "Find" } });
// @ts-expect-error: words without a provider are the root's to give
DataViewsPagination(internals, { messages: { search: "Find" } });
DataViews(internals, {
  provider,
  // @ts-expect-error: the collection has no field "nmae"
  labels: { fields: { nmae: "Host" } },
});

/* A part's own props, and undefined for each optional one. */
DataViewsSearch(internals, { label: undefined, placeholder: "Find" });
// @ts-expect-error: the search's value is the query's
DataViewsSearch(internals, { value: "node" });
DataViewsActionBar(internals, { indicator: null, children: undefined });
DataViewsQueryBar(internals, { presets: undefined, quickFilters: undefined });

/* A source says what it already holds. */
createDataViewsProvider({
  collection: machines,
  source: createMachinesSource(),
});
const { readDelivery, ...silent } = createMachinesSource();
createDataViewsProvider({
  collection: machines,
  // @ts-expect-error: a source that holds nothing says so: `() => null`
  source: silent,
});
export const held: Source<Machine>["readDelivery"] = readDelivery;

/* The entry for SvelteKit gives what a provider takes. */
createDataViewsProvider({
  collection: machines,
  navigation: useKitNavigation(),
  source: useLoadedSource(() => loaded, { capabilities }),
});

/* A wrapper names the types it passes on. */
export const passed = <TRow extends object, TValues extends object>(
  list: DeclaredColumns<TRow, TValues>,
) => DataViewsTable(internals, { columns: list, label: "Records" });
