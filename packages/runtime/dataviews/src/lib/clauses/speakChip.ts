import type { ResolvedLabels } from "../labels/index.js";
import type { DataViewsMessages } from "../messages/index.js";
import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
import nameRefused from "./nameRefused.js";
import speakClause from "./speakClause.js";
import speakRange from "./speakRange.js";
import type { QueryClause } from "./types.js";

/**
 * One chip's clause as it is spoken: a conjunct as `speakClause` speaks
 * it, a range as `speakRange` does, the search by its text, and a refused
 * parameter by its name. What names a read-only chip and its remove
 * control, and what its removal says. Pure.
 *
 * @param clause - The chip's clause.
 * @param schema - The collection's schema, which spells its values.
 * @param names - The words the data is named by.
 * @param messages - The root's messages.
 * @returns The clause in words.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function speakChip(
  clause: QueryClause,
  schema: Schema<readonly SchemaFieldDefinition[]>,
  names: ResolvedLabels,
  messages: DataViewsMessages,
): string {
  switch (clause.kind) {
    case "predicate":
      return speakClause(
        { kind: "predicate", origin: null, ...clause.predicate },
        schema,
        names,
        messages,
      );
    case "range":
      return speakRange(clause.lower, clause.upper, schema, names, messages);
    case "search":
      return messages.searchClause(clause.search);
    case "refused":
      return nameRefused(clause.issue, names, messages);
  }
}
