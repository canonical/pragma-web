import type {
  Collection,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { DataViewsScope } from "./types.js";

/**
 * The enclosing root's scope, typed by the collection it is asked with. Called
 * while a component initialises, as `getContext` is.
 *
 * @param collection - The very collection the root's provider was built over.
 * @returns The scope. Every member is a getter: read it where it is used, and
 * name parts of it through `$derived`.
 * @throws Outside a root, or over another collection than the root's.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare function getDataViews<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(collection: Collection<TFields, TRow>): DataViewsScope<TFields, TRow>;

export default getDataViews;
