import { listFacetOptions, type PlacedConjunct } from "../clauses/index.js";
import type { PredicateOperand } from "../query/index.js";
import type { Count } from "../result/index.js";
import { spellWireKey } from "../wire/index.js";
import { SEARCH_PAST } from "./constants.js";
import type {
  FilterCommand,
  FilterControl,
  FilterScene,
  PresentedFilter,
  QuickFilter,
} from "./types.js";

/** The operators that hold a set of options. */
type SetOperator = "isAny" | "isNone";

/** What each set turns into, and the words that offer it. */
const OTHER_SET = Object.freeze({
  isAny: { operator: "isNone", message: "matchNoneInstead" },
  isNone: { operator: "isAny", message: "matchAnyInstead" },
} as const);

/** An option no counted record holds. */
const NO_RECORDS: Count = Object.freeze({ kind: "exact", value: 0 });

/** The operator of the set a panel edits: the one standing, or one offered. */
const readSetOperator = (
  standing: PlacedConjunct | undefined,
  offered: FilterScene["offered"],
): SetOperator => {
  if (standing !== undefined) {
    return standing.ref.operator === "isNone" ? "isNone" : "isAny";
  }
  // None-of where any-of is not offered, so the panel is never a dead end.
  return offered.includes("isAny") || !offered.includes("isNone")
    ? "isAny"
    : "isNone";
};

/** The field's options: the schema's, or the server's and those still held. */
const listAllOptions = (
  { definition, facet }: FilterScene<"choices">,
  held: readonly PredicateOperand[],
): readonly PredicateOperand[] =>
  definition.options ?? [
    ...new Set([
      ...listFacetOptions(facet.latest ?? undefined),
      ...held.map(String),
    ]),
  ];

/** How many records hold an option, in words; null where nobody counted. */
const spellCount = (
  { facet: { answered }, messages }: Pick<FilterScene, "facet" | "messages">,
  option: PredicateOperand,
): string | null => {
  if (answered?.kind !== "values") return null;
  const text = String(option);
  const count =
    answered.values.find(({ value }) => String(value) === text)?.count ??
    NO_RECORDS;
  return count.kind === "unknown" ? null : messages.facetCount(count);
};

/**
 * A choice's panel: the field's first set as checkboxes, a search over many,
 * how many records hold each, and the switch between any-of and none-of.
 * Pure.
 *
 * @param scene - The filter, its conjuncts, its facet and the words.
 * @returns The panel, and what each control does.
 */
export default function presentChoices(
  scene: FilterScene<"choices">,
): PresentedFilter<
  Omit<
    Extract<QuickFilter, { readonly options: unknown }>,
    | "arrangement"
    | "field"
    | "label"
    | "applied"
    | "appliedLabel"
    | "condition"
    | "hidden"
    | "panelId"
  >
> {
  const { conjuncts, offered, label, messages, names, facet } = scene;
  const { field } = scene.definition;
  const standing = conjuncts.find(
    ({ ref }) => ref.operator === "isAny" || ref.operator === "isNone",
  );
  const operator = readSetOperator(standing, offered);
  const held = standing?.predicate.operands ?? [];
  const all = listAllOptions(scene, held);
  const wanted = scene.search.trim().toLocaleLowerCase();
  // Typed text finds an option by its label or by its value.
  const found = all.filter((option) =>
    [names.readOptionLabel(field, option), String(option)].some((word) =>
      word.toLocaleLowerCase().includes(wanted),
    ),
  );

  const toggle = (option: PredicateOperand): FilterCommand => {
    const operands = held.includes(option)
      ? held.filter((operand) => operand !== option)
      : [...held, option];
    // The last untick removes the set, which held what was unticked.
    return standing !== undefined && operands.length === 0
      ? { kind: "editPredicates", remove: [standing.ref], add: [] }
      : {
          kind: "setPredicate",
          predicate: { field, operator, operands },
          nth: standing?.ref.nth,
        };
  };
  const options = facet.isAwaited
    ? []
    : found.map((option) => {
        return {
          id: `${field}:option:${typeof option}:${String(option)}`,
          option,
          isChecked: held.includes(option),
          isDisabled: !offered.includes(operator),
        };
      });

  const search =
    scene.isScripted && all.length > SEARCH_PAST
      ? {
          id: `${field}:search`,
          label: messages.searchOptions({ label }),
          text: scene.search,
        }
      : null;
  const other = OTHER_SET[operator];
  const canSwitch =
    scene.isScripted &&
    standing !== undefined &&
    offered.includes(other.operator);
  const switchId = `${field}:switch`;

  const spellShown = (count: number): string =>
    count === 0 ? messages.optionsNone : messages.optionsShown({ count });
  const readStatus = (): string => {
    if (facet.isAwaited) return messages.optionsPending;
    if (wanted !== "") return spellShown(found.length);
    return scene.wasAwaited ? spellShown(all.length) : "";
  };
  const readEmptyText = (): string | null => {
    if (facet.isAwaited) return messages.optionsPending;
    return found.length === 0 ? messages.optionsNone : null;
  };

  const controls: readonly FilterControl[] = [
    ...(search === null
      ? []
      : [{ id: search.id, field, act: { kind: "search" } } as const]),
    ...options
      .filter(({ isDisabled }) => !isDisabled)
      .map(
        ({ id, option }): FilterControl => ({
          id,
          field,
          act: { kind: "command", command: toggle(option), isListed: true },
        }),
      ),
    ...(canSwitch
      ? [
          {
            id: switchId,
            field,
            act: {
              kind: "command",
              command: {
                kind: "editPredicates",
                remove: [standing.ref],
                add: [{ field, operator: other.operator, operands: held }],
              },
              isListed: false,
            },
          } as const,
        ]
      : []),
  ];
  return {
    words: {
      kind: "choices",
      legend: messages.operatorPhrase({ operator, operands: [], label }),
      search,
      options: options.map(({ id, option, isChecked, isDisabled }) => ({
        id,
        label: names.readOptionLabel(field, option),
        checked: isChecked,
        disabled: isDisabled,
        count: spellCount(scene, option),
        name: scene.hasHref ? spellWireKey(field, operator) : null,
        value: String(option),
      })),
      emptyText: readEmptyText(),
      status: readStatus(),
      switch: canSwitch
        ? { id: switchId, label: messages[other.message] }
        : null,
    },
    controls,
  };
}
