import type {
  Collection,
  DataViewsProvider,
  FilterHandles,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { getDataViewsRoot } from "./context.js";

/** The enclosing root as its collection types it. */
export type DataViewsScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = {
  readonly provider: Omit<
    DataViewsProvider<TFields, TRow>,
    "observe" | "reset"
  >;
  readonly filters: FilterHandles<TFields>;
};

/**
 * Read the enclosing root's typed scope. It holds no rune and starts nothing:
 * a context read, so `get`, as Svelte spells `getContext`. The members are
 * accessors: read them where they are used, never destructured.
 *
 * @throws Outside a root, or over another collection than the root's.
 */
export default function getDataViews<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(collection: Collection<TFields, TRow>): DataViewsScope<TFields, TRow> {
  const root = getDataViewsRoot("getDataViews");
  const read = (): typeof root => {
    // By reference: the witness proves the types the cast below restores.
    if ((root.provider.collection as object) !== collection) {
      throw new Error(
        "getDataViews was passed a collection that is not the enclosing root's",
      );
    }
    return root;
  };
  read();
  return {
    get provider() {
      return read().provider as unknown as DataViewsProvider<TFields, TRow>;
    },
    get filters() {
      return read().filters as unknown as FilterHandles<TFields>;
    },
  };
}
