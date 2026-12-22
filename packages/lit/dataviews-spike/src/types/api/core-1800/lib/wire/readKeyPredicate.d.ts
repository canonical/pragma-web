import { type Schema, type SchemaFieldDefinition } from "../schema/index.js";
import type { KeyReading } from "./types.js";
/**
 * What one filter key's values read as, a blank read as no value: the
 * issues they raise, and the conjunct they spell with the values it takes,
 * or null. The one reading the decoder and the carry share. Pure.
 */
export default function readKeyPredicate(key: string, values: readonly string[], schema: Schema<readonly SchemaFieldDefinition[]>, definition: SchemaFieldDefinition): KeyReading;
