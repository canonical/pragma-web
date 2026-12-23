// First, so LitElement can hydrate before any element is defined.
import "@lit-labs/ssr-client/lit-element-hydrate-support.js";
import {
  createDataViewsProvider,
  createLoadedSource,
  createWindowNavigation,
  type InitialState,
  type LoadedAnswer,
} from "@canonical/dataviews-core";
import { hydrate } from "@lit-labs/ssr-client";
import { render } from "lit";
import "../lib/index.js";
import "../lib/OneRoot/OneRoot.js";
import type DataTable from "../lib/DataTable/DataTable.js";
import type DataViews from "../lib/DataViews/DataViews.js";
import type DataViewsFilters from "../lib/DataViewsFilters/DataViewsFilters.js";
import type OneRoot from "../lib/OneRoot/OneRoot.js";
import type PaginationBar from "../lib/PaginationBar/PaginationBar.js";
import type QueryBar from "../lib/QueryBar/QueryBar.js";
import stats from "../lib/stats.js";
import { columns, resizableColumns, slottedColumns } from "./columns.js";
import { type Cve, capabilities, cves } from "./cves.js";
import { PRIMARY, QUICK, ROUTES, SIZES, renderSlotted } from "./page.js";
import { createViews } from "./views.js";

type Handoff = {
  readonly initialState: InitialState;
  readonly loaded: LoadedAnswer<Cve>;
};

const { initialState, loaded } = JSON.parse(
  document.getElementById("dataviews-state")?.textContent ?? "",
) as Handoff;

/** The page's loader: asks the endpoint for the query in force. */
const load = async (): Promise<void> => {
  const { slice, window } = provider.store.query.state.get();
  const query = { slice, window };
  const href = provider.store.query.spellHref(query) ?? "";
  try {
    const response = await fetch(
      `/api/cves${new URL(href, location.href).search}`,
    );
    const answer = await response.json();
    source.accept(
      response.ok ? { query, page: answer } : { query, failure: answer },
    );
  } catch (error) {
    source.accept({ query, failure: String(error) });
  }
};
const source = createLoadedSource<Cve>({ loaded, capabilities, reload: load });

const provider = createDataViewsProvider({
  collection: cves,
  source,
  navigation: createWindowNavigation(),
  initialState,
  views: createViews(),
});
provider.store.query.state.subscribe(load);

const table = document.querySelector<DataTable>("ds-data-table");
if (table !== null) {
  const route = ROUTES[location.pathname];
  table.settings = route === "bar";
  table.columns =
    { slots: slottedColumns, bar: resizableColumns }[String(route)] ?? columns;
  if (route === "slots") {
    // The page, not the table, must follow the rows and redraw its slots.
    hydrate(renderSlotted(provider), table);
    provider.store.result.state.subscribe(() => {
      render(renderSlotted(provider), table);
    });
  }
}
const filters = document.querySelector<DataViewsFilters>(
  "ds-data-views-filters",
);
if (filters !== null) {
  filters.primary = PRIMARY;
}
const bar = document.querySelector<PaginationBar>("ds-pagination-bar");
if (bar !== null) {
  bar.sizes = SIZES;
}
const search = document.querySelector<QueryBar>("ds-data-views-query-bar");
if (search !== null) {
  search.quickFilters = QUICK;
}
const one = document.querySelector<OneRoot>("ds-data-views-one-root");
if (one !== null) {
  Object.assign(one, { columns, primary: PRIMARY, provider });
}
const root = document.querySelector<DataViews>("ds-data-views");
if (root !== null) {
  root.provider = provider;
}

Object.assign(window, { spike: { provider, stats } });
