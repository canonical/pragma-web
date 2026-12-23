import type { ResolvedLabels } from "../labels/index.js";
import type { PredicateOperand } from "../query/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import spellOperand from "./spellOperand.js";

/**
 * An operand as the bar shows and speaks it: a choices field's option by
 * its label, any other as an Entry spells it. Pure.
 *
 * @param definition - The operand's field, if the schema has it.
 * @param operand - The operand, as the clause holds it.
 * @param names - The names the bar gives the data.
 * @param decimalSeparator - The separator a number is written with.
 * @returns The operand's text.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function showOperand(
  definition: SchemaFieldDefinition | undefined,
  operand: PredicateOperand,
  names: ResolvedLabels,
  decimalSeparator: string,
): string {
  return definition?.kind === "choices"
    ? names.readOptionLabel(definition.field, operand)
    : spellOperand(definition, operand, decimalSeparator);
}
