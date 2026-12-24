import type {
  Collection,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { narrowProvider } from "@canonical/dataviews-core/bindings";
import createScope from "./createScope.js";
import rootContext from "./rootContext.js";
import type { DataViewsScope } from "./types.js";

const [getRoot, , hasRoot] = rootContext;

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
export default function getDataViews<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(collection: Collection<TFields, TRow>): DataViewsScope<TFields, TRow> {
  if (!hasRoot()) {
    throw new Error("getDataViews must be used inside a DataViews root");
  }
  const root = getRoot();
  // Refused as it is asked, not at the first read.
  narrowProvider(root.provider, collection, "getDataViews");
  return createScope(root, collection);
}
