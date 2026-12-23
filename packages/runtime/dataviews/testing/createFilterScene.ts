import { listFieldConjuncts } from "../src/lib/clauses/index.js";
import { createCollection } from "../src/lib/collection/index.js";
import { resolveLabels } from "../src/lib/labels/index.js";
import { resolveMessages } from "../src/lib/messages/index.js";
import { createRequestNavigation } from "../src/lib/navigation/index.js";
import { createDataViewsProvider } from "../src/lib/provider/index.js";
import type { FilterScene } from "../src/lib/quickFilters/types.js";
import type { SchemaFieldDefinition } from "../src/lib/schema/index.js";
import {
  createArraySource,
  listOfferedOperators,
} from "../src/lib/source/index.js";
import readId from "./readId.js";

/**
 * What a quick filter on one field is presented from, on a page without
 * scripts that opens at a query.
 *
 * @param definition - The field.
 * @param params - The query.
 * @returns The scene.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createFilterScene<
  TDefinition extends SchemaFieldDefinition,
>(
  definition: TDefinition,
  params = "",
): Omit<FilterScene, "definition"> & { readonly definition: TDefinition } {
  const collection = createCollection({
    identify: readId,
    fields: [definition],
  });
  const provider = createDataViewsProvider({
    collection,
    source: createArraySource({ collection, rows: [] }),
    navigation: createRequestNavigation({ url: `/m?${params}` }),
  });
  const group = provider.store.query;
  const names = resolveLabels(collection, {});
  return {
    definition,
    label: names.readFieldLabel(definition.field),
    conjuncts: listFieldConjuncts(group.state.get(), definition.field),
    offered: listOfferedOperators(definition, provider.capabilities),
    group,
    messages: resolveMessages({}),
    names,
    hasHref: true,
    isScripted: false,
    facet: { latest: null, answered: null, isAwaited: false },
    wasAwaited: false,
    search: "",
    readTyped: () => null,
  };
}
