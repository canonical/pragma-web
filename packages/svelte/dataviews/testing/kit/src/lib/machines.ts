import {
  createArraySource,
  createCollection,
  decodeQuery,
  type LoadedAnswer,
} from "@canonical/dataviews-core";
import { createColumns } from "@canonical/dataviews-svelte";

/** One record of the application. */
export type Machine = {
  readonly id: string;
  readonly name: string;
  readonly status: "running" | "failed";
  readonly cores: number;
};

export const machines = createCollection({
  identify: (machine: Machine) => machine.id,
  noun: { singular: "machine", plural: "machines" },
  fields: [
    { field: "name", kind: "text", label: "Host" },
    {
      field: "status",
      kind: "choices",
      label: "Status",
      options: ["running", "failed"],
    },
    { field: "cores", kind: "number", label: "Cores" },
  ],
});

export const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", rowHeader: true, sortable: true },
    { field: "status" },
    { field: "cores", sortable: true },
  ],
});

/** Enough machines for three pages of fifty. */
const rows: readonly Machine[] = Array.from({ length: 120 }, (_unused, at) => ({
  id: `m-${at + 1}`,
  name: `host-${String(at + 1).padStart(3, "0")}`,
  status: at % 3 === 0 ? "failed" : "running",
  cores: 2 + (at % 4) * 2,
}));

/** What stands in for the application's database: it answers at once. */
const table = createArraySource({
  collection: machines,
  rows,
  searchFields: ["name"],
});

/** What the server can do with a query, which the browser's source says too. */
export const { capabilities } = table;

/**
 * Answer one address as a `load` function does: the page its query asks for.
 *
 * @param search - The address's query string.
 * @returns The answer, plain data a server can send.
 */
export const readMachines = (search: string): LoadedAnswer<Machine> => {
  const { slice, window } = decodeQuery({
    schema: machines.schema,
    params: new URLSearchParams(search),
    capabilities,
  });
  const query = { slice, window };
  const delivery = table.readDelivery({
    ...query,
    requestId: "load",
    facets: [],
    refresh: false,
  });
  return delivery?.status === "succeeded"
    ? { query, page: delivery.page }
    : { query, failure: "The machines could not be read." };
};
