import type { Applicability, RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import readProviderHost from "./readProviderHost.js";
import type { DataViewsProvider } from "./types.js";

/**
 * Whether a field applies to a row, by the record types the schema scopes it
 * to. A cell of one that does not is neither a value nor empty, and says so.
 *
 * @param provider - The provider the row came from.
 * @param field - The field's name.
 * @param row - The row.
 * @returns "applies" for every field of a collection of one type, and for
 * one that is scoped to no type.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readApplicability<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  provider: DataViewsProvider<TFields, TRow>,
  field: string,
  row: TRow,
): Applicability {
  return readProviderHost(provider).readApplicability(field, row);
}
