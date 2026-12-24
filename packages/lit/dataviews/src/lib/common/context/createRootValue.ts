import type { AnyDataViewsProvider } from "@canonical/dataviews-core";
import {
  createAnnouncer,
  createFilterInputs,
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import type { TemplateResult } from "lit";
import type { RootValue, RootWords } from "./types.js";

/**
 * Make what one root shares over a provider. Creating it subscribes to
 * nothing: whoever draws the root observes the provider, the filter records
 * and the announcer once it has drawn.
 *
 * @param provider - The provider, already checked.
 * @param words - The messages and the labels the root was given.
 * @param previous - What the root shared before: over the same provider its
 * filter records and its announcer are kept, so new words end no edit and
 * drop no announcement.
 * @returns The value, another object than `previous`.
 */
export default function createRootValue(
  provider: AnyDataViewsProvider,
  { messages, labels }: RootWords = {},
  previous?: RootValue,
): RootValue {
  const kept = previous?.provider === provider ? previous : undefined;
  return {
    provider,
    messages: resolveMessages(messages),
    names: resolveLabels(provider.collection, labels),
    announcer: kept?.announcer ?? createAnnouncer<TemplateResult>(),
    inputs: kept?.inputs ?? createFilterInputs({ provider }),
  };
}
