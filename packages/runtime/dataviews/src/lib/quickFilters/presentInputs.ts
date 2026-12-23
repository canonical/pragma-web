import { spellOperand } from "../clauses/index.js";
import type { PredicateOperator } from "../query/index.js";
import { spellWireKey } from "../wire/index.js";
import type { FilterScene, PresentedFilter, QuickFilter } from "./types.js";

/** The kinds a value is typed for. */
type TypedKind = "number" | "date" | "text";

/** The bounds of a number or a date, in reading order. */
const BOUNDS: readonly PredicateOperator[] = ["gte", "lte"];

/** What an input is named by: a bound's end, or a text's operator. */
const nameInput = (
  operator: PredicateOperator,
  { definition: { kind }, label, messages }: FilterScene<TypedKind>,
): string => {
  if (kind === "text") {
    return messages.operatorPhrase({ operator, operands: [], label });
  }
  return operator === "gte"
    ? messages.filterFrom(label)
    : messages.filterTo(label);
};

/**
 * A typed field's panel: an input per bound, or per operator of a text, each
 * holding what applies until something else is typed. Pure.
 *
 * @param scene - The filter, its conjuncts, the words and what is typed.
 * @returns The inputs, and the conjunct each edits.
 */
export default function presentInputs(
  scene: FilterScene<TypedKind>,
): PresentedFilter<
  Pick<
    Extract<QuickFilter, { readonly inputs: unknown }>,
    "kind" | "hint" | "inputs"
  >
> {
  const { definition, conjuncts, offered, messages, hasHref } = scene;
  const { field, kind } = definition;
  const operators =
    kind === "text"
      ? offered
      : BOUNDS.filter((operator) => offered.includes(operator));
  const units = kind === "number" ? definition.units : undefined;
  // Until scripts run the form submits what shows, and the wire reads a point.
  const separator =
    hasHref && !scene.isScripted ? "." : messages.decimalSeparator;
  const places = operators.map((operator) => ({
    id: `${field}:${operator}`,
    operator,
    standing:
      conjuncts.find(({ ref }) => ref.operator === operator && ref.nth === 0) ??
      null,
  }));
  return {
    words: {
      kind,
      hint:
        units === undefined
          ? null
          : messages.numberFormat(units.display.map(({ symbol }) => symbol)),
      inputs: places.map(({ id, operator, standing }) => {
        const typed = scene.readTyped(id);
        const applies = standing?.predicate.operands.at(0);
        return {
          id,
          operator,
          label: nameInput(operator, scene),
          value:
            typed?.text ??
            (applies === undefined
              ? ""
              : spellOperand(definition, applies, separator)),
          fault: typed?.fault ?? null,
          name: hasHref ? spellWireKey(field, operator) : null,
        };
      }),
    },
    controls: places.map(({ id, operator, standing }) => ({
      id,
      field,
      act: { kind: "input", operator, standing },
    })),
  };
}
