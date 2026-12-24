import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ReactElement } from "react";
import { Announcer } from "../../../../../common/index.js";
import { usePartScope } from "../../../hooks/index.js";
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
 * Reads the enclosing root, whose announcer says what its controls did, or the
 * `provider` it is given: a table given one is its own root, with its own words
 * and its own announcer. This implementation renders the provider's rows as a
 * native table, with sorting, selection, resizing, column settings and optional
 * virtualization; no inline editing or grouping yet.
 *
 * `import { DataViewsTable } from "@canonical/dataviews-react";`
 *
 * @throws With neither a provider nor a root, or over columns that
 * `createColumns` did not make or that were declared for another collection.
 *
 * @implements ds:apps.pattern.datatable
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsTable<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider: given,
  messages: words,
  labels,
  ...props
}: DataViewsTableProps<TFields, TRow>): ReactElement {
  const { provider, messages, names, announce, announcer } = usePartScope(
    "DataViewsTable",
    { provider: given, messages: words, labels },
  );
  return (
    <ScopedDataTable
      {...props}
      provider={narrowRootRecords<TRow>(provider)}
      messages={messages}
      names={names}
      announce={announce}
      announcer={announcer && <Announcer ref={announcer} />}
    />
  );
}
