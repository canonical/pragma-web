/**
 * What the server-backed stories share: the columns as declared, the names
 * and page sizes of the parts, and the source text written from them.
 */

import { machineCollection } from "@canonical/dataviews-core/testing";
import { createColumns } from "../../index.js";

/**
 * The machine columns as declared, each headed by its field's label and
 * ordered by the header where the source can.
 */
export const SERVER_BACKED_DECLARATIONS = [
  { field: "name", sortable: true },
  { field: "status", sortable: true },
  { field: "cores", sortable: true },
  { field: "region", sortable: true },
  { field: "owner", sortable: true },
] as const;

/** The server-backed machine columns, over the machine collection. */
export const SERVER_BACKED_COLUMNS = createColumns({
  collection: machineCollection,
  columns: SERVER_BACKED_DECLARATIONS,
});

/** The machine columns, as source text written from their declarations. */
export const SERVER_BACKED_COLUMNS_CODE = `const columns = createColumns({
  collection: machineCollection,
  columns: [
${SERVER_BACKED_DECLARATIONS.map(
  ({ field, sortable }) =>
    `    { field: ${JSON.stringify(field)}, sortable: ${String(sortable)} },`,
).join("\n")}
  ],
});`;

/** The fields whose facets the server-backed screen asks its endpoint for. */
export const SERVER_BACKED_FACETS = ["status", "cores"] as const;

/**
 * What the screen names its parts, and the page sizes it offers: read by
 * the screen and by the source text of its composition alike. The fields
 * are named by the collection's labels.
 */
export const SERVER_BACKED_PARTS = {
  searchLabel: "Search machines",
  tableLabel: "Machines",
  sizes: [5, 10],
} as const satisfies {
  readonly searchLabel: string;
  readonly tableLabel: string;
  readonly sizes: readonly number[];
};

/** The entries whose elements the server-backed screen places. */
export const SERVER_BACKED_ELEMENTS = [
  "DataViews",
  "DataViewsFilters",
  "DataViewsPagination",
  "DataViewsSearch",
  "DataViewsTable",
] as const;

/**
 * The composition every server-backed story draws, as the source of a Lit
 * template written from the parts it names.
 */
export const SERVER_BACKED_RENDER_CODE = `<ds-data-views .provider=\${provider}>
  <ds-data-views-search label=${JSON.stringify(SERVER_BACKED_PARTS.searchLabel)}></ds-data-views-search>
  <ds-data-views-filters></ds-data-views-filters>
  <ds-data-views-table
    label=${JSON.stringify(SERVER_BACKED_PARTS.tableLabel)}
    .columns=\${columns}
    .getRowLabel=\${nameMachine}
  ></ds-data-views-table>
  <ds-data-views-pagination .sizes=\${[${SERVER_BACKED_PARTS.sizes.join(", ")}]}></ds-data-views-pagination>
</ds-data-views>`;
