import type { ResolvedLabels } from "../labels/index.js";
import type { DataViewsMessages } from "../messages/index.js";
import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
import showOperand from "./showOperand.js";
import type { QueryBarDraft } from "./types.js";

/**
 * A clause as it is spoken, from the messages record: its field's label,
 * its operator's spoken words and its values, as far as they are chosen,
 * or the search by its text. What names its chip and its remove control,
 * and what an announcement says of it. Pure.
 *
 * @param draft - The clause, built, edited or applied.
 * @param schema - The collection's schema, which spells its values.
 * @param names - The words the data is named by.
 * @param messages - The root's messages.
 * @returns The clause in words.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function speakClause(
  draft: QueryBarDraft,
  schema: Schema<readonly SchemaFieldDefinition[]>,
  names: ResolvedLabels,
  messages: DataViewsMessages,
): string {
  if (draft.kind === "search") return messages.searchClause(draft.text);
  const label = names.readFieldLabel(draft.field);
  if (draft.operator === null) return label;
  const definition = schema.findField(draft.field);
  return messages.queryClause({
    phrase: messages.operatorPhrase({
      operator: draft.operator,
      operands: draft.operands,
      label,
    }),
    // Presence speaks its value in its operator.
    values:
      draft.operator === "isSet"
        ? []
        : draft.operands.map((operand) =>
            showOperand(definition, operand, names, messages.decimalSeparator),
          ),
  });
}
