import type { DataTableColumn } from "../types.js";
import assertOneRowHeader from "./assertOneRowHeader.js";

/**
 * The columns with the one that heads each row never hidden, whatever it
 * declared: hiding it would take the row's name with it. The same list
 * where no column heads the rows.
 *
 * @param columns - The table's columns, in order.
 * @returns The columns, the row header unhideable.
 * @throws When two columns are declared the row header, naming both.
 */
export default function pinRowHeader<TColumn extends DataTableColumn<never>>(
  columns: readonly TColumn[],
): readonly TColumn[] {
  const header = assertOneRowHeader(columns);
  return header === undefined || header.hideable === false
    ? columns
    : columns.map((column) =>
        column === header ? { ...column, hideable: false } : column,
      );
}
