import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import { useContext } from "react";
import { useAnnouncer, useLabels, useMessages } from "../../../hooks/index.js";
import Context from "../Context.js";
import { widenRootProvider } from "../common/utils/index.js";
import type { UsePartScopeProps, UsePartScopeResult } from "./types.js";

/**
 * What a part that takes an optional provider works with. Given one, the part
 * is its own root: that provider, its own words and names, and an announcer
 * of its own. Left out, all of it is the enclosing root's.
 *
 * @throws When the provider given is not one `createDataViewsProvider` built,
 * and with neither a provider nor a root.
 */
export default function usePartScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  ...[part, { provider, messages, labels }]: UsePartScopeProps<TFields, TRow>
): UsePartScopeResult {
  const root = useContext(Context);
  if (provider !== undefined && !isDataViewsProvider(provider)) {
    throw new Error(
      `${part} requires a provider created by createDataViewsProvider`,
    );
  }
  const owner =
    provider === undefined ? root?.provider : widenRootProvider(provider);
  if (owner === undefined) {
    throw new Error(
      `${part} must be used inside a DataViews root, or given a provider`,
    );
  }
  const words = useMessages({ messages });
  const names = useLabels<readonly SchemaFieldDefinition[]>(owner.collection, {
    labels,
  });
  const { ref, announce } = useAnnouncer();
  if (provider === undefined && root !== undefined) {
    return {
      provider: owner,
      messages: root.messages,
      names: root.names,
      announce: root.announce,
    };
  }
  return { provider: owner, messages: words, names, announce, announcer: ref };
}
