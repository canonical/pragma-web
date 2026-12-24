/**
 * What the server-backed stories share: the columns as declared, the names
 * and page sizes of the parts, and the source text written from them.
 */

import { machineCollection } from "@canonical/dataviews-core/testing";
import { createColumns } from "../../lib/columns/index.js";

/**
 * The machine columns as declared, each headed by its field's label and
 * ordered by the header where the source can.
 */
const SERVER_BACKED_DECLARATIONS = [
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
export const SERVER_BACKED_COLUMNS_CODE = `export const columns = createColumns({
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

/** The query the server-backed screen starts from: five machines a page. */
export const SERVER_BACKED_QUERY = "page=1&size=5";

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

/**
 * The composition every server-backed story draws, as the markup an
 * application writes, from the parts it names.
 */
export const SERVER_BACKED_MARKUP = `<DataViews {provider}>
  <DataViewsSearch label=${JSON.stringify(SERVER_BACKED_PARTS.searchLabel)} />
  <DataViewsFilters />
  <DataViewsTable {columns} label=${JSON.stringify(SERVER_BACKED_PARTS.tableLabel)} getRowLabel={(machine) => machine.name} />
  <DataViewsPagination sizes={[${SERVER_BACKED_PARTS.sizes.join(", ")}]} />
</DataViews>`;
