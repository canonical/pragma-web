/** What the table's private parts share. */

import type { ColumnContent, DataTableColumn } from "../../../columns/types.js";
import type { PartScope } from "../../../scope/types.js";

/** A column with its heading: its own `header`, or its field's label. */
export type HeadedColumn = DataTableColumn & { readonly header: string };

/** Names a record's row, over any record. */
export type RowLabeller = (row: never, rowId: string) => string;

/** What a table puts in reach of its own parts. */
export type TableContext = {
  /** The provider and words the table works with. */
  readonly scope: PartScope;
  /**
   * What the application draws for a column: of two contents for one
   * column, the one that started last. Undefined where it draws nothing.
   */
  readonly readContent: (columnId: string) => ColumnContent | undefined;
};
