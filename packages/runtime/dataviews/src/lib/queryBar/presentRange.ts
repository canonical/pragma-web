import {
  type QueryRangeClause,
  speakRange,
  spellOperand,
  spellOperator,
} from "../clauses/index.js";
import type { ScopeWords } from "../machine/index.js";
import presentEntry from "./presentEntry.js";
import type { OpenClause, QueryBarClause } from "./types.js";

/**
 * A field's two bounds as one chip shows them: the field, then each bound's
 * operator and value as one part, the one being edited in an entry. Pure.
 *
 * @param clause - The range.
 * @param open - The open bound, or null while neither is edited.
 * @param removeHref - Where removing it leads, or null.
 * @param words - The words it is shown in.
 * @returns The chip.
 */
export default function presentRange(
  clause: QueryRangeClause,
  open: OpenClause | null,
  removeHref: string | null,
  words: ScopeWords,
): QueryBarClause {
  const { schema, names, messages } = words;
  const { id, field } = clause;
  const label = names.readFieldLabel(field);
  const definition = schema.findField(field);
  const spoken = speakRange(
    clause.lower,
    clause.upper,
    schema,
    names,
    messages,
  );
  const openOperator = open?.draft.origin?.ref?.operator;

  const presentBound = (
    bound: "lower" | "upper",
  ): QueryBarClause["parts"][number] => {
    const { operator, operands } = clause[bound];
    const phrase = spellOperator(operator, operands, messages);
    const values = operands.map((operand) =>
      spellOperand(definition, operand, messages.decimalSeparator),
    );
    return {
      id: `${id}:${bound}`,
      part: "value",
      shown: `${phrase.shown} ${values.join(", ")}`,
      spoken: messages.queryClause({ phrase: phrase.spoken, values }),
      condition: "range",
    };
  };

  const openBound =
    openOperator === undefined
      ? null
      : openOperator === "gte"
        ? "lower"
        : "upper";
  return {
    id,
    kind: "range",
    label: spoken,
    removeId: `${id}:remove`,
    removeLabel: messages.removeClause(spoken),
    removeHref,
    refusal: null,
    parts: [
      {
        id: `${id}:field`,
        part: "field",
        shown: label,
        spoken: null,
        condition: null,
      },
      ...(["lower", "upper"] as const)
        .filter((bound) => bound !== openBound)
        .map(presentBound),
    ],
    entry:
      open === null || openBound === null
        ? null
        : presentEntry(
            open,
            {
              clauseId: id,
              field,
              label: messages.clauseBound({ label, bound: openBound }),
              position: openBound === "lower" ? 1 : 2,
            },
            words,
          ),
  };
}
