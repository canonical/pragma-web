import type { ColumnBase } from "./types.js";

/**
 * Throw where two columns are declared the row header, naming both. Pure.
 *
 * @throws When more than one column heads the row.
 */
export default function assertOneRowHeader(
  columns: readonly Pick<ColumnBase, "id" | "rowHeader">[],
): void {
  const headers = columns.filter(({ rowHeader }) => rowHeader === true);
  if (headers.length > 1) {
    const named = headers.map(({ id }) => `"${id}"`).join(" and ");
    throw new Error(`columns ${named} each head the row; a row has one`);
  }
}
