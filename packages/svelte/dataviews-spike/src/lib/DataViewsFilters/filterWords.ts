import type {
  DataViewsMessages,
  PredicateOperator,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { FilterFeedback } from "@canonical/dataviews-core/bindings";

/** An operator that matches text. */
export type TextFilterOperator = "contains" | "is" | "startsWith" | "endsWith";

/** A filter's name: its operator said over its field's label. */
export const phraseOperator = (
  messages: DataViewsMessages,
  operator: PredicateOperator,
  label: string,
): string =>
  ({
    gte: () => messages.filterFrom(label),
    lte: () => messages.filterTo(label),
    isSet: () => label,
  })[operator as "gte" | "lte" | "isSet"]?.() ??
  messages.operatorPhrase({ operator, operands: [], label });

/** The symbol of the unit a field's bounds are read in, if any. */
export const readUnit = (
  definition: SchemaFieldDefinition,
): string | undefined =>
  definition.kind === "number" ? definition.units?.base : undefined;

/** Why the text typed does not apply, or null where it does. */
export const describeFeedback = (
  feedback: FilterFeedback,
  retained: boolean,
  messages: DataViewsMessages,
): string | null => {
  switch (feedback.status) {
    case "none":
    case "applied":
      return null;
    case "incomplete":
      return messages.filterIncomplete(retained);
    case "invalid":
      return messages.filterRefused({
        reasons: [feedback.reason],
        retained: feedback.retainsPredicate,
      });
    case "refused":
      return messages.filterRefused({
        reasons: feedback.refusals.map(({ reason }) => reason),
        retained: feedback.retainsPredicate,
      });
  }
};
