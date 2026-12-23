import type { PredicateOperator } from "../query/index.js";
import type { FiltersScene } from "./types.js";

/** The words of an operator over a field, before any unit. */
const phraseOperator = (
  { label, messages }: Pick<FiltersScene, "label" | "messages">,
  operator: PredicateOperator,
): string => {
  switch (operator) {
    case "gte":
      return messages.filterFrom(label);
    case "lte":
      return messages.filterTo(label);
    case "isSet":
      return label;
    default:
      return messages.operatorPhrase({ operator, operands: [], label });
  }
};

/**
 * What a control is called: a bound by from or to, and the unit its number
 * is read in; presence by the field alone; any other by its operator's
 * phrase, with no values. Pure.
 *
 * @param scene - The field and the words.
 * @param operator - The operator the control edits.
 * @returns The name.
 */
export default function phraseControl(
  scene: Pick<FiltersScene, "definition" | "label" | "messages">,
  operator: PredicateOperator,
): string {
  const { definition, messages } = scene;
  const name = phraseOperator(scene, operator);
  return definition.kind === "number" && definition.units !== undefined
    ? messages.filterInUnit({ name, symbol: definition.units.base })
    : name;
}
