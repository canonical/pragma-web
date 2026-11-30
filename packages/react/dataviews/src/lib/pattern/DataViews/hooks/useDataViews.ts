import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { useContext, useMemo } from "react";
import Context from "../Context.js";
import { narrowRootScope } from "../common/utils/index.js";
import type { UseDataViewsProps, UseDataViewsResult } from "./types.js";

/**
 * Read the enclosing DataViews root's typed collection scope.
 *
 * The collection is the type and identity witness: it must be the exact
 * module-scope collection the enclosing root's provider was built over, and
 * a nested root over another collection rejects it rather than answering
 * with the wrong records typed as the right ones. The returned scope is
 * stable across renders for the root's lifetime.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function useDataViews<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  ...[collection]: UseDataViewsProps<TFields, TRow>
): UseDataViewsResult<TFields, TRow> {
  const root = useContext(Context);
  if (root === undefined) {
    throw new Error("useDataViews must be used inside a DataViews root");
  }
  const { provider, filters } = narrowRootScope(root, collection);
  return useMemo(
    () => ({
      collection: provider.collection,
      capabilities: provider.capabilities,
      store: provider.store,
      views: provider.views,
      filters,
      refresh: provider.refresh,
      runAction: provider.runAction,
    }),
    [provider, filters],
  );
}
