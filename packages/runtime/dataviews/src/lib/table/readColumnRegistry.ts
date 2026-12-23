import type { SchemaFieldDefinition } from "../schema/index.js";

/** What a list of columns remembers of its collection. */
type DeclaredOver = {
  readonly schema: {
    readonly fieldNames: readonly SchemaFieldDefinition["field"][];
  };
};

/**
 * The registry pairing each declared list of columns with the collection it
 * was declared over. Held weakly and keyed by the list itself, so a copy
 * finds nothing. A `WeakMap` cannot be frozen, so it lives here rather than
 * among the constants.
 */
const COLUMN_COLLECTIONS = new WeakMap<object, DeclaredOver>();

/**
 * Read the registry of declared columns: the same map on every call.
 *
 * @note Impure: the registry is module state that declaring columns writes.
 */
export default function readColumnRegistry(): WeakMap<object, DeclaredOver> {
  return COLUMN_COLLECTIONS;
}
