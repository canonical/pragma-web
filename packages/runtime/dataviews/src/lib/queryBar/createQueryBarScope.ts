import { assertInvariant } from "../assertion/index.js";
import { findContradictions } from "../clauses/index.js";
import { type BindingContext, createScope } from "../machine/index.js";
import { readProviderHost } from "../provider/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { listOfferedOperators } from "../source/index.js";
import type { QueryBarConfig, QueryBarPreset, QueryBarScope } from "./types.js";

/** A field without presets. */
const NO_PRESETS: readonly QueryBarPreset[] = Object.freeze([]);

/**
 * Gather what every piece of the bar reads: the query group and its host,
 * the words, presets and announcer handed over last, and what it says.
 *
 * @note Impure: holds the words and configuration `update` replaces.
 *
 * @param context - The provider, and the root's words.
 * @param config - The bar's presets.
 * @returns The scope.
 */
export default function createQueryBarScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  config: QueryBarConfig,
): QueryBarScope {
  const { provider } = context;
  const scope = createScope(context);
  const { group, schema, capabilities } = scope;
  let { presets } = config;

  return {
    ...scope,
    host: readProviderHost(provider),
    readPresets: (field) => presets?.[field] ?? NO_PRESETS,
    listOffered: (field) =>
      listOfferedOperators(
        assertInvariant(
          schema.findField(field),
          "a clause is on a field of the schema",
        ),
        capabilities,
      ),
    listContradictions: () =>
      findContradictions(group.state.get().slice, schema),
    update: (next) => {
      scope.update(next);
      if ("presets" in next) presets = next.presets;
    },
  };
}
