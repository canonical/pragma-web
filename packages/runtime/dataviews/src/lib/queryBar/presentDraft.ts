import {
  listParts,
  readDraftId,
  showOperand,
  speakClause,
  spellOperator,
} from "../clauses/index.js";
import type { ScopeWords } from "../machine/index.js";
import { readCondition } from "../query/index.js";
import presentEntry from "./presentEntry.js";
import type { OpenClause, PredicateDraft, QueryBarClause } from "./types.js";

/** What one part of a clause shows. */
type PartWords = QueryBarClause["parts"][number];

/** One part in words, or null while the clause has nothing for it. */
const presentPart = (
  draft: PredicateDraft,
  part: PartWords["part"],
  { schema, names, messages }: ScopeWords,
): PartWords | null => {
  const { field, operator, operands } = draft;
  const shared = { id: `${readDraftId(draft)}:${part}`, part };
  const plain = { ...shared, spoken: null, condition: null };
  if (part === "field") {
    return { ...plain, shown: names.readFieldLabel(field) };
  }
  if (operator === null) return null;
  if (part === "operator") {
    const { shown, spoken } = spellOperator(operator, operands, messages);
    return {
      ...shared,
      shown,
      spoken: shown === spoken ? null : spoken,
      condition: readCondition({ field, operator, operands }),
    };
  }
  if (operands.length === 0) return null;
  const definition = schema.findField(field);
  const values = operands.map((operand) =>
    showOperand(definition, operand, names, messages.decimalSeparator),
  );
  return { ...plain, shown: values.join(", ") };
};

/** The name of the entry that takes a part. */
const nameEntry = (
  draft: PredicateDraft,
  part: PartWords["part"],
  { names, messages }: ScopeWords,
): string => {
  if (part === "field") return messages.clauseField;
  const label = names.readFieldLabel(draft.field);
  return part === "operator"
    ? messages.clauseOperator(label)
    : messages.clauseValue(label);
};

/**
 * A clause on one field as its chip shows it, applied or being built: its
 * field, operator and values, with an entry in place of the part edited. A
 * choice's values stay beside the entry that adds to them. Pure.
 *
 * @param draft - The clause as it stands, edits included.
 * @param open - The same clause with its entry, or null while none is open.
 * @param removeHref - Where removing it leads, or null.
 * @param words - The words it is shown in.
 * @returns The chip.
 */
export default function presentDraft(
  draft: PredicateDraft,
  open: OpenClause | null,
  removeHref: string | null,
  words: ScopeWords,
): QueryBarClause {
  const { schema, names, messages } = words;
  const id = readDraftId(draft);
  const spoken = speakClause(draft, schema, names, messages);
  const isChoice = schema.findField(draft.field)?.kind === "choices";
  const order = listParts(draft);
  const presentAll = (
    parts: readonly PartWords["part"][],
  ): readonly PartWords[] =>
    parts.flatMap((part) => presentPart(draft, part, words) ?? []);

  const at = open === null ? order.length : order.indexOf(open.part);
  const keepsValues = isChoice && open?.part === "value";
  const before = presentAll(order.slice(0, keepsValues ? at + 1 : at));
  return {
    id,
    kind: draft.origin === null ? "draft" : "filter",
    label: spoken,
    removeId: `${id}:remove`,
    removeLabel: messages.removeClause(spoken),
    removeHref,
    refusal: null,
    parts: [...before, ...presentAll(order.slice(at + 1))],
    entry:
      open === null
        ? null
        : presentEntry(
            open,
            {
              clauseId: id,
              field: draft.field,
              label: nameEntry(draft, open.part, words),
              position: before.length,
            },
            words,
          ),
  };
}
