import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
/**
 * Whether one parameter belongs to a collection's query: a written name, a
 * field, or any `field__…` address of one — a refused operator included, so
 * the encoder clears what the decoder reported. A delimited name whose
 * prefix is no field is the host's, unless its suffix is one of the
 * grammar's operators: that spelling is a filter, on a field the collection
 * does not declare.
 */
export default function isOwnedKey(key: string, schema: Schema<readonly SchemaFieldDefinition[]>): boolean;
