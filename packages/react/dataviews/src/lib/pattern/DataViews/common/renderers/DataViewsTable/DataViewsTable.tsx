import type { RowRecord } from "@canonical/dataviews-core";
import type { ReactElement } from "react";
import { useDataViewsRoot } from "../../../hooks/index.js";
import { narrowRootRecords } from "../../utils/index.js";
import { ScopedDataTable } from "../DataTable/index.js";
import type { DataViewsTableProps } from "./types.js";

/**
 * The data table presents structured data in rows and columns, with sorting,
 * row selection, inline editing, column management and grouping. It suits
 * application products where users work with medium to large datasets, and it
 * adapts across viewport sizes. Use it for machine inventories, user lists and
 * job histories, where users compare records attribute by attribute. Each of
 * its parts is documented as a separate subcomponent.
 *
 * Bound to the enclosing root, whose announcer says what its controls did;
 * throws outside one, and where `createColumns` declared its columns over
 * another collection.
 *
 * `import { DataViewsTable } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.pattern.datatable
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsTable<TRow extends object = RowRecord>(
  props: DataViewsTableProps<TRow>,
): ReactElement {
  const { provider, messages, names, announce } =
    useDataViewsRoot("DataViewsTable");
  return (
    <ScopedDataTable
      {...props}
      provider={narrowRootRecords(provider, props.columns, "DataViewsTable")}
      messages={messages}
      names={names}
      announce={announce}
    />
  );
}
