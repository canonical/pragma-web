// First, so LitElement can hydrate before any element is defined.
import "@lit-labs/ssr-client/lit-element-hydrate-support.js";
import {
  createDataViewsProvider,
  type DataViewsSnapshot,
} from "@canonical/dataviews-core";
import { hydrate } from "@lit-labs/ssr-client";
import { render } from "lit";
import "../lib/index.js";
import "../lib/OneRoot/OneRoot.js";
import type DataTable from "../lib/DataTable/DataTable.js";
import type DataViews from "../lib/DataViews/DataViews.js";
import type DataViewsFilters from "../lib/DataViewsFilters/DataViewsFilters.js";
import type OneRoot from "../lib/OneRoot/OneRoot.js";
import stats from "../lib/stats.js";
import { columns, slottedColumns } from "./columns.js";
import createBrowserLocation from "./createBrowserLocation.js";
import createHeldSource, { type HeldPage } from "./createHeldSource.js";
import { capabilities, cves } from "./cves.js";
import { filter, ROUTES, renderSlotted } from "./page.js";

type Handoff = {
  readonly snapshot: DataViewsSnapshot;
  readonly held: HeldPage;
};

const handoff = JSON.parse(
  document.getElementById("dataviews-state")?.textContent ?? "",
) as Handoff;

const provider = createDataViewsProvider({
  collection: cves,
  source: createHeldSource("/api/cves", capabilities, handoff.held),
  location: createBrowserLocation(),
  snapshot: handoff.snapshot,
});
// Before anything observes it: draws what the server drew.
provider.refresh();

const table = document.querySelector<DataTable>("ds-data-table");
if (table !== null) {
  const route = ROUTES[location.pathname];
  table.columns = route === "slots" ? slottedColumns : columns;
  if (route === "slots") {
    // The page, not the table, must follow the rows and redraw its slots.
    hydrate(renderSlotted(provider), table);
    provider.rows.subscribe(() => {
      render(renderSlotted(provider), table);
    });
  }
}
const filters = document.querySelector<DataViewsFilters>(
  "ds-data-views-filters",
);
if (filters !== null) {
  filters.filter = filter;
}
const one = document.querySelector<OneRoot>("ds-data-views-one-root");
if (one !== null) {
  Object.assign(one, { columns, filter, provider });
}
const root = document.querySelector<DataViews>("ds-data-views");
if (root !== null) {
  root.provider = provider;
}

Object.assign(window, { spike: { provider, stats } });
