import { createCollection } from "../src/lib/collection/index.js";
import {
  createFilterInputs,
  type FilterHandle,
} from "../src/lib/filter/index.js";
import type { FiltersScene } from "../src/lib/filtersForm/types.js";
import { resolveLabels } from "../src/lib/labels/index.js";
import { resolveMessages } from "../src/lib/messages/index.js";
import { createRequestNavigation } from "../src/lib/navigation/index.js";
import { createDataViewsProvider } from "../src/lib/provider/index.js";
import type { SchemaFieldDefinition } from "../src/lib/schema/index.js";
import {
  createArraySource,
  listOfferedOperators,
} from "../src/lib/source/index.js";
import readId from "./readId.js";

/**
 * What the filters form presents one field from, on a page without scripts
 * that opens at a query.
 *
 * @param definition - The field.
 * @param params - The query.
 * @returns The scene.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createFiltersScene<
  TDefinition extends SchemaFieldDefinition,
>(definition: TDefinition, params = ""): FiltersScene<TDefinition> {
  const collection = createCollection({
    identify: readId,
    fields: [definition],
  });
  const provider = createDataViewsProvider({
    collection,
    source: createArraySource({ collection, rows: [] }),
    navigation: createRequestNavigation({ url: `/m?${params}` }),
    facets: definition.kind === "choices" ? [definition.field] : [],
  });
  const handles: Readonly<Record<string, object>> = createFilterInputs({
    provider,
  }).handles;
  const names = resolveLabels(collection, {});
  return {
    definition,
    label: names.readFieldLabel(definition.field),
    offered: listOfferedOperators(definition, provider.capabilities),
    findHandle: <TApplied>(operator: string) =>
      Reflect.get(
        Object(handles[definition.field]),
        operator,
      ) as FilterHandle<TApplied>,
    group: provider.store.query,
    messages: resolveMessages({}),
    names,
    hasHref: true,
    isScripted: false,
    facet: null,
    serverOptions: [],
    isShownByOne: false,
    isHeld: false,
    match: null,
  };
}
