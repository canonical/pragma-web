import { type RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { RecordTyping, RecordTypingConfig } from "./types.js";
/**
 * Create one collection's record typing: the type scoping of every field
 * indexed, and the memory of what type each selected identity was
 * displayed as. The declaration itself — the discriminator and its names —
 * was checked when the collection was created.
 *
 * A monomorphic collection builds none of this; the provider holds null
 * instead and answers from that.
 *
 * @note Impure by design: the typing remembers the type of each selected
 * identity across row replacements; that memory is its purpose.
 */
export default function createRecordTyping<TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord>(config: RecordTypingConfig<TFields, TRow>): RecordTyping<TRow>;
