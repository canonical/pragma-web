import { readEntryFormat } from "../clauses/index.js";
import type { ScopeWords } from "../machine/index.js";
import type { OpenClause, QueryBarClause } from "./types.js";

/** Where an entry stands: its chip, its field, its name and its place. */
type PresentEntryConfig = {
  /** The chip's id. */
  readonly clauseId: string;
  readonly field: string;
  readonly label: string;
  /** It stands after this many of the clause's parts. */
  readonly position: number;
};

/**
 * The text field inside a chip: what is typed, how a value is spelled, and
 * why it cannot be read. Pure.
 *
 * @param open - The open clause.
 * @param config - Where the entry stands.
 * @param words - The words it is shown in.
 * @returns The entry.
 */
export default function presentEntry(
  { part, typed, invalid }: OpenClause,
  { clauseId, field, label, position }: PresentEntryConfig,
  { schema, messages }: ScopeWords,
): NonNullable<QueryBarClause["entry"]> {
  const format = readEntryFormat(
    schema.findField(field),
    part,
    typed,
    messages,
  );
  return {
    id: `${clauseId}:entry`,
    part,
    position,
    label,
    value: typed,
    format: format.formatDescription ?? null,
    template: format.template ?? null,
    suffix: format.template === undefined ? (format.suffix ?? null) : null,
    fault: invalid === null ? null : messages.clauseInvalid(invalid),
  };
}
