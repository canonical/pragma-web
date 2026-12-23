import { arePredicatesEqual } from "../query/index.js";
import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
import type { PredicateDraft } from "./types.js";

/**
 * A clause as its value part opens: a choice still holding the values that
 * apply opens empty, so the first one picked replaces them. Pure.
 *
 * @param draft - The clause.
 * @param schema - The schema its field is one of.
 * @returns The clause to open.
 */
export default function readValueEdit(
  draft: PredicateDraft,
  schema: Schema<readonly SchemaFieldDefinition[]>,
): PredicateDraft {
  return draft.origin !== null &&
    schema.findField(draft.field)?.kind === "choices" &&
    arePredicatesEqual(draft.origin.held, {
      ...draft.origin.held,
      operands: draft.operands,
    })
    ? { ...draft, operands: [] }
    : draft;
}
