import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
import { createRowScopes } from "@canonical/dataviews-core/bindings";
import { useEffect, useMemo } from "react";
import type { UseRowScopesProps, UseRowScopesResult } from "./types.js";

/**
 * The row-scope registry of one mounted renderer.
 *
 * The registry is minted per provider and observed field list. The caller
 * holds that list at a stable reference — a caller who rebuilds its column
 * array on every render must not re-mint one scope, one channel or one
 * subscription. Scopes live for as long as their row is modelled and the
 * registry dies with the renderer.
 *
 * @note Impure: the registry observes the store's result and selection from
 * an effect while mounted.
 */
export default function useRowScopes<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  ...[provider, fields]: UseRowScopesProps<TFields, TRow>
): UseRowScopesResult<TRow> {
  const scopes = useMemo(
    () =>
      createRowScopes<TRow>({
        result: provider.store.result.state,
        selection: provider.store.selection.state,
        fields,
      }),
    [provider, fields],
  );
  // Subscribed from an effect, never from the render that built it: React
  // may discard a render — StrictMode double-invokes the body, and a
  // concurrent render can be thrown away — and a registry that subscribed
  // at construction would go on observing with nothing left to detach it.
  useEffect(() => scopes.observe(), [scopes]);
  return scopes;
}
