import type { Applicability } from "../rows/index.js";
import readAnyProviderHost from "./readAnyProviderHost.js";
import type { AnyDataViewsProvider } from "./types.js";

/**
 * Whether a field applies to a row, by the record types the schema scopes it
 * to. A cell of one that does not is neither a value nor empty, and says so.
 *
 * It reads the row's type name alone, so it asks nothing of the record's
 * type: a provider held over any collection is answered as a typed one is.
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
export default function readApplicability(
  provider: AnyDataViewsProvider,
  field: string,
  row: object,
): Applicability {
  return readAnyProviderHost(provider).readApplicability(field, row);
}
