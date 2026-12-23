import type { Scenario } from "@canonical/dataviews-core/testing";
import { html, nothing } from "lit";
import "../../src/lib/index.js";

export type Setup = Parameters<Parameters<Scenario["run"]>[0]>[0];
type Part = Setup["parts"][number];

const renderPart = (part: Part): unknown => {
  switch (part.part) {
    case "Table":
      return html`<ds-data-table
        id=${part.id ?? nothing}
        label=${part.label ?? ""}
        .selectable=${part.selectable === true}
        .settings=${part.settings === true}
        .columns=${part.columns}
      ></ds-data-table>`;
    case "Pagination":
      return html`<ds-pagination-bar></ds-pagination-bar>`;
    case "QueryBar":
      return html`<ds-data-views-query-bar
        .quickFilters=${part.quickFilters}
        .presets=${part.presets}
      ></ds-data-views-query-bar>`;
    case "Filters":
      return html`<ds-data-views-filters .primary=${part.primary}></ds-data-views-filters>`;
    case "SortPanel":
      return html`<ds-data-views-sort-panel></ds-data-views-sort-panel>`;
    case "SavedViews":
      return html`<ds-data-views-saved-views></ds-data-views-saved-views>`;
    default:
      throw new Error(`no part ${part.part} in Lit`);
  }
};

/** The page a scenario asks for, as the server and the browser draw it. */
export default function renderParts({
  provider,
  parts,
  messages,
}: Setup): unknown {
  return html`<ds-data-views .messages=${messages} .provider=${provider}>${parts.map(renderPart)}</ds-data-views>`;
}
