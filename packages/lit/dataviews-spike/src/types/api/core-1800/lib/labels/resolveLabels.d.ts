import type { Collection } from "../collection/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsLabels, ResolvedLabels } from "./types.js";
/**
 * The names a root's parts use: the root's labels, then what the
 * collection declares, then each field's name and each option's value. A
 * label given as `undefined` is left out, so a lookup that missed keeps
 * the collection's name. Frozen, so no part can rename another's data.
 *
 * @param collection - The collection whose data is named.
 * @param labels - The root's labels, in the reader's language.
 * @returns The noun and the two readers every part names data by.
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function resolveLabels<TFields extends readonly SchemaFieldDefinition[], TRow extends object>(collection: Collection<TFields, TRow>, labels?: DataViewsLabels<TFields>): ResolvedLabels;
