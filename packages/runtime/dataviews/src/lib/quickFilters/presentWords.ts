import { readQuickFilterOptions, spellCommandHref } from "../clauses/index.js";
import type { PredicateEdit, PredicateOperand } from "../query/index.js";
import type {
  FilterControl,
  FilterScene,
  PresentedFilter,
  QuickFilter,
} from "./types.js";

/** An edit that changes nothing: its word leads to the query as it stands. */
const NO_EDIT: PredicateEdit = Object.freeze({ remove: [], add: [] });

/** A word's id: two values that print alike stay two words. */
const spellWordId = (field: string, value: PredicateOperand | null): string =>
  `${field}:word:${value === null ? "" : `${typeof value}:${String(value)}`}`;

/**
 * A choice's values as words, each the edit that choosing it makes, and a
 * link to it until scripts run. Pure.
 *
 * @param scene - The filter, its conjuncts and the words.
 * @returns The words, and what each does.
 */
export default function presentWords({
  definition,
  conjuncts,
  group,
  messages,
  names,
  isScripted,
}: FilterScene<"choices">): PresentedFilter<
  Pick<
    Extract<QuickFilter, { readonly arrangement: "words" }>,
    "arrangement" | "kind" | "multiple" | "words"
  >
> {
  const { field, options = [] } = definition;
  const multiple = definition.multiple === true;
  const words = readQuickFilterOptions({
    field,
    options,
    multiple,
    conjuncts,
    allLabel: messages.allOptions,
    names,
  });
  return {
    words: {
      arrangement: "words",
      kind: "choices",
      multiple,
      words: words.map(({ value, label, current, excluded, edit }) => ({
        id: spellWordId(field, value),
        label,
        current,
        excludedLabel: excluded
          ? messages.optionExcluded({ value: label })
          : null,
        href: isScripted
          ? null
          : spellCommandHref(group, {
              kind: "editPredicates",
              ...(edit ?? NO_EDIT),
            }),
      })),
    },
    controls: words.map(
      ({ value, edit }): FilterControl => ({
        id: spellWordId(field, value),
        field,
        act: {
          kind: "command",
          command: edit === null ? null : { kind: "editPredicates", ...edit },
          isListed: false,
        },
      }),
    ),
  };
}
