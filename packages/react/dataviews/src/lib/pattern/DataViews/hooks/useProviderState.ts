import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  createFilterInputs,
  isDataViewsProvider,
  readProviderHost,
} from "@canonical/dataviews-core/bindings";
import { useEffect, useMemo } from "react";
import { useAnnouncer, useLabels, useMessages } from "../../../hooks/index.js";
import { widenRootProvider } from "../common/utils/index.js";
import type { UseProviderStateProps, UseProviderStateResult } from "./types.js";

/**
 * The state of one DataViews root: it observes the provider for as long
 * as the root is mounted, owns the root's filter records, resolves the
 * words its parts speak and the names they give the data, and holds the
 * one announcer they speak through.
 *
 * Observing is ref-counted on the provider, so the standalone parts inside
 * the root observing it too costs nothing, and a rehearsal mount and
 * unmount leaves a provider that starts again on the kept mount. Nothing
 * subscribes during render: the records are built in a memo and observed,
 * like the provider, from an effect, so a render React throws away leaves
 * nothing listening and a server render starts nothing.
 *
 * @note Impure: observes the provider and the filter records from effects.
 */
export default function useProviderState<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  ...[provider, { messages, labels } = {}]: UseProviderStateProps<TFields, TRow>
): UseProviderStateResult {
  if (!isDataViewsProvider(provider)) {
    throw new Error(
      "DataViews requires a provider created by createDataViewsProvider",
    );
  }
  const widest = widenRootProvider(provider);
  const inputs = useMemo(
    () => createFilterInputs({ host: readProviderHost(widest) }),
    [widest],
  );
  const words = useMessages({ messages });
  const names = useLabels(provider.collection, { labels });
  const { ref, announce } = useAnnouncer();
  useEffect(() => provider.observe(), [provider]);
  useEffect(() => inputs.observe(), [inputs]);
  return useMemo(
    () => ({
      provider: widest,
      filters: inputs.handles,
      endSessions: inputs.endSessions,
      messages: words,
      names,
      announce,
      announcer: ref,
    }),
    [widest, inputs, words, names, announce, ref],
  );
}
