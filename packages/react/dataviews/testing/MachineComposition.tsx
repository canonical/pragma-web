import {
  type MachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import type { ReactElement } from "react";
import { createColumns } from "../src/lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViews,
  DataViewsFilters,
  DataViewsPagination,
  DataViewsSearch,
  DataViewsTable,
} from "../src/lib/pattern/DataViews/index.js";

/** The table's columns: cores alone sort, so one header claims an ordering. */
const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", header: "Name" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores", sortable: true },
  ],
});

/**
 * The connected composition a server renders and a client hydrates: the
 * search, the filters, the machines' table and the pagination bar, over one
 * provider.
 */
export default function MachineComposition({
  provider,
}: {
  readonly provider: MachineProvider;
}): ReactElement {
  return (
    <DataViews provider={provider}>
      <DataViewsSearch label="Search machines" />
      <DataViewsFilters />
      <DataViewsTable
        id="t"
        columns={columns}
        label="Machines"
        footer={<DataViewsPagination sizes={[25, 50, 100]} />}
      />
    </DataViews>
  );
}
