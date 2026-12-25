/** The filters' stories, as an application would write them. */

export const columns = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;

export const markup = `<DataViews {provider}>
  <DataViewsFilters />
  <DataViewsTable {provider} {columns} label="Machines" />
</DataViews>`;

export const primaryMarkup = `<DataViews {provider}>
  <DataViewsFilters primary={["status"]} />
  <DataViewsTable {provider} {columns} label="Machines" />
</DataViews>`;

export const withoutCoresCode = `// withoutCores.ts
import type { Source } from "@canonical/dataviews-core";
import type { Machine } from "./machines.js";

// What a source declares is what the filters offer. An endpoint that cannot
// filter or order by cores leaves the field out of its declaration; this
// takes it out of the local source's, which declares every schema field.
export const withoutCores = (source: Source<Machine>): Source<Machine> => {
  const { cores: _cores, ...filter } = source.capabilities.filter;
  return {
    ...source,
    capabilities: {
      ...source.capabilities,
      filter,
      sort: {
        ...source.capabilities.sort,
        fields: source.capabilities.sort.fields.filter(
          (field) => field !== "cores",
        ),
      },
    },
  };
};`;

export const regionCollectionCode = `// Regions are a choice whose options the server lists.
export const machineCollection = createCollection({
  identify: (machine: Machine) => machine.id,
  fields: [
    { field: "status", kind: "choices", label: "Status", options: ["running", "failed", "pending"] },
    { field: "region", kind: "choices", label: "Region" },
  ],
});`;

/** What every story over the spare machines shows: their own collection. */
export const spareCode = {
  collection: `export const machineCollection = createCollection({
  identify: (machine: Machine) => machine.id,
  noun: { singular: "machine", plural: "machines" },
  fields: [
    { field: "name", kind: "text", label: "Host" },
    {
      field: "memory",
      kind: "number",
      label: "Memory",
      min: 0,
      // Stored in MiB, typed in either unit.
      units: {
        base: "MiB",
        display: [
          { symbol: "MiB", factor: 1 },
          { symbol: "GiB", factor: 1024 },
        ],
      },
    },
    { field: "owner", kind: "presence", label: "Owner" },
    {
      field: "tags",
      kind: "choices",
      label: "Tags",
      options: ["ex-gpu", "ex-nvme"],
      multiple: true,
    },
  ],
});`,
  source:
    "createArraySource({ rows: machines, collection: machineCollection })",
};

export const spareColumns = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "memory", header: "Memory" },
    { field: "owner", header: "Owner" },
  ],
});`;

/** The filters as given, over the spare machines' table. */
export const spellSpareMarkup = (filters: string): string =>
  `<DataViews {provider}>
  ${filters}
  <DataViewsTable {columns} label="Spare machines" />
</DataViews>`;

/** The filters alone, as the stories of a page without scripts draw them. */
export const filtersAloneMarkup = `<DataViews {provider}>
  <DataViewsFilters />
</DataViews>`;
