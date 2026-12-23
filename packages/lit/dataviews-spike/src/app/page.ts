import type {
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { html } from "lit";
import type { AnyProvider } from "../lib/context/rootContext.js";
import type { ChoiceFilter } from "../lib/types.js";
import { columns, resizableColumns, slottedColumns } from "./columns.js";
import { type Cve, PRIORITIES } from "./cves.js";

export type Route = "composed" | "one" | "slots" | "bar";

export const ROUTES: Readonly<Record<string, Route>> = {
  "/": "composed",
  "/one": "one",
  "/slots": "slots",
  "/bar": "bar",
};

export const QUICK = [{ field: "priority", arrangement: "button" }] as const;

export const SIZES = [25, 50, 100];

export const filter: ChoiceFilter = {
  field: "priority",
  options: PRIORITIES,
};

/** What a page using slots must draw itself, on the server and per page. */
export const renderSlotted = (provider: AnyProvider): unknown =>
  (provider as DataViewsProvider<readonly SchemaFieldDefinition[], Cve>).store.result.state
    .get()
    .rows.entries.map(
      ({ id, record }) =>
        html`<app-cve-priority slot=${`priority:${id}`} .level=${record.priority}></app-cve-priority>`,
    );

/** The markup of one route, from the server; the client connects to it. */
export const renderRoute = (route: Route, provider: AnyProvider): unknown => {
  switch (route) {
    case "one":
      return html`<ds-data-views-one-root .provider=${provider} .columns=${columns} .filter=${filter} label="CVEs"></ds-data-views-one-root>`;
    case "slots":
      return html`<ds-data-views .provider=${provider}><ds-data-table label="CVEs" .columns=${slottedColumns}>${renderSlotted(provider)}</ds-data-table></ds-data-views>`;
    case "bar":
      return html`<ds-data-views .provider=${provider}><ds-data-views-query-bar .quickFilters=${QUICK}></ds-data-views-query-bar><ds-data-views-sort-panel></ds-data-views-sort-panel><ds-data-views-saved-views></ds-data-views-saved-views><ds-data-table id="cves" label="CVEs" .settings=${true} .columns=${resizableColumns}></ds-data-table><ds-pagination-bar .sizes=${SIZES}></ds-pagination-bar></ds-data-views>`;
    default:
      return html`<ds-data-views .provider=${provider}><ds-data-views-filters .filter=${filter}></ds-data-views-filters><ds-data-table label="CVEs" .columns=${columns}></ds-data-table><ds-pagination-bar .sizes=${SIZES}></ds-pagination-bar></ds-data-views>`;
  }
};
