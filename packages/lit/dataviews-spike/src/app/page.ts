import type { ReadonlyChannel, RowModel } from "@canonical/dataviews-core";
import { html } from "lit";
import type { AnyProvider } from "../lib/context/rootContext.js";
import type { ChoiceFilter } from "../lib/types.js";
import { columns, slottedColumns } from "./columns.js";
import { type Cve, PRIORITIES } from "./cves.js";

export type Route = "composed" | "one" | "button" | "host" | "slots";

export const ROUTES: Readonly<Record<string, Route>> = {
  "/": "composed",
  "/one": "one",
  "/button": "button",
  "/host": "host",
  "/slots": "slots",
};

export const filter: ChoiceFilter = {
  field: "priority",
  label: "Priority",
  options: PRIORITIES,
};

/** What a page using slots must draw itself, on the server and per page. */
export const renderSlotted = (provider: AnyProvider): unknown =>
  (provider.rows as ReadonlyChannel<RowModel<Cve>>)
    .get()
    .entries.map(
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
    default:
      return html`<ds-data-views .provider=${provider}><ds-data-views-filters .filter=${filter}></ds-data-views-filters><ds-data-table label="CVEs" sort-control=${route === "button" ? "button" : "link"} selection-binding=${route === "host" ? "host" : "part"} .columns=${columns}></ds-data-table><ds-pagination-bar></ds-pagination-bar></ds-data-views>`;
  }
};
