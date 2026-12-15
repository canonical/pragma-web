import type { DataTableColumn } from "../types.js";

/**
 * The one column that heads each row, or undefined where none does.
 *
 * @param columns - The table's columns, in order.
 * @returns The row header's column, if any.
 * @throws When two columns are declared the row header, naming both.
 */
export default function assertOneRowHeader<
  TColumn extends DataTableColumn<never>,
>(columns: readonly TColumn[]): TColumn | undefined {
  const headers = columns.filter((column) => column.rowHeader === true);
  if (headers.length > 1) {
    const named = headers.map((column) => `"${column.id}"`).join(" and ");
    throw new Error(`columns ${named} each head the row; a row has one`);
  }
  return headers.at(0);
}
