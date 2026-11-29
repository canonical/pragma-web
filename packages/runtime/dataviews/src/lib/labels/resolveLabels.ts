import type { Collection } from "../collection/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsLabels, ResolvedLabels } from "./types.js";

/**
 * The names a root's parts use: the root's labels, declared for its tests.
 *
 * @throws Always, until the cascade is built.
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function resolveLabels<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  _collection: Collection<TFields, TRow>,
  _labels?: DataViewsLabels<TFields>,
): ResolvedLabels {
  throw new Error("The label cascade is declared, not built yet.");
}
