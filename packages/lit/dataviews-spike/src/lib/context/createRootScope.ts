import type {
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import {
  createAnnouncer,
  createFilterInputs,
  readProviderHost,
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import type { AnyProvider, RootScope } from "./rootContext.js";

export type RootWords = {
  readonly messages?: Partial<DataViewsMessages> | undefined;
  // biome-ignore lint/suspicious/noExplicitAny: a custom element cannot carry type parameters
  readonly labels?: DataViewsLabels<any> | undefined;
};

/** The scope of one provider; the same provider keeps its records. */
export default function createRootScope(
  provider: AnyProvider,
  { messages, labels }: RootWords = {},
  previous?: RootScope,
): RootScope {
  const kept = previous?.provider === provider ? previous : undefined;
  return {
    provider,
    messages: resolveMessages(messages),
    names: resolveLabels(provider.collection, labels),
    announcer: kept?.announcer ?? createAnnouncer<string>(),
    inputs:
      kept?.inputs ?? createFilterInputs({ host: readProviderHost(provider) }),
  };
}
