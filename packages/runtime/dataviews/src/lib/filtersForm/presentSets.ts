import type { PredicateOperand } from "../query/index.js";
import type { Count } from "../result/index.js";
import { spellWireKey } from "../wire/index.js";
import { GROUP_ID } from "./constants.js";
import phraseControl from "./phraseControl.js";
import presentFurther from "./presentFurther.js";
import spellActionHref from "./spellActionHref.js";
import spellCount from "./spellCount.js";
import type {
  FieldOf,
  FiltersAct,
  FiltersControl,
  FiltersScene,
  PresentedControls,
} from "./types.js";

/** What each set turns into, and the words that offer it. */
const OTHER_SET = Object.freeze({
  isAny: { operator: "isNone", message: "matchNoneInstead" },
  isNone: { operator: "isAny", message: "matchAnyInstead" },
} as const);

/** How many records hold each option, by its text; null where nobody counted. */
const readCounts = ({
  definition: { options },
  facet,
}: FiltersScene<FieldOf<"choices">>): ReadonlyMap<string, Count> | null =>
  facet?.kind === "values"
    ? new Map(
        facet.values
          // A declared option is counted from the value it is, by its type, as
          // a set matches it; the server's are text.
          .filter(
            ({ value }) =>
              options === undefined ||
              (value !== true && options.includes(value)),
          )
          .map(({ value, count }) => [String(value), count]),
      )
    : null;

/** One set as checkboxes, or null where it has none to show. */
const presentSet = (
  scene: FiltersScene<FieldOf<"choices">>,
  operator: "isAny" | "isNone",
): {
  readonly control: FiltersControl;
  readonly acts: readonly FiltersAct[];
} | null => {
  const { definition, offered, messages, names } = scene;
  const { field, options: declared } = definition;
  const other = OTHER_SET[operator];
  const handle = scene.findHandle<ReadonlySet<PredicateOperand>>(operator);
  const applied = handle.applied.get();
  const isStanding = applied.kind === "value";
  const held = isStanding ? [...applied.value] : [];
  const isDeclared = offered.includes(operator);
  const canTurn = offered.includes(other.operator);
  // With nothing standing, any-of is offered, and none-of only without it: a
  // set that stands turns into the other.
  const isOffered = isDeclared && (operator === "isAny" || !canTurn);
  if (!isOffered && !isStanding) return null;
  // Each option once as its text, the set's own after those listed.
  const listed: readonly PredicateOperand[] = declared ?? [
    ...new Set([...scene.serverOptions, ...held.map(String)]),
  ];
  if (listed.length === 0) return null;

  const id = `${field}:${operator}`;
  const counts = readCounts(scene);
  const options = listed.map((option, place) => {
    const checked = isStanding && applied.value.has(option);
    return {
      option,
      // Whether the checkbox goes with the choice, or is disabled by it.
      leaves:
        !isDeclared ||
        // Listed only because the set held it.
        (declared === undefined && place >= scene.serverOptions.length) ||
        // The last one taken from the set.
        (checked && held.length === 1 && (!isOffered || scene.isShownByOne)),
      shown: {
        id: `${id}:${typeof option}:${String(option)}`,
        label: names.readOptionLabel(field, option),
        value: String(option),
        checked,
        disabled: !isDeclared && !checked,
        count:
          counts === null
            ? null
            : spellCount(counts.get(String(option)), messages),
      },
    };
  });
  /** The set with one option more or less, in the order listed. */
  const toggle = (
    option: PredicateOperand,
  ): readonly PredicateOperand[] | null => {
    const next = options.flatMap((candidate) =>
      (candidate.option === option) !== candidate.shown.checked
        ? [candidate.option]
        : [],
    );
    return next.length === 0 ? null : next;
  };

  // Onto an empty set only: turning into one that stands would replace it.
  const turned =
    canTurn &&
    isStanding &&
    scene.findHandle(other.operator).applied.get().kind === "empty"
      ? {
          id: `${id}:switch`,
          edit: {
            remove: [{ field, operator, nth: handle.nth.get() }],
            add: [{ field, operator: other.operator, operands: held }],
          },
        }
      : null;
  const { further, acts } = presentFurther(scene, operator);
  return {
    control: {
      kind: "choices",
      id,
      label: phraseControl(scene, operator),
      name: scene.hasHref ? spellWireKey(field, operator) : null,
      options: options.map(({ shown }) => shown),
      switch:
        turned === null
          ? null
          : {
              id: turned.id,
              label: messages[other.message],
              href: spellActionHref(scene, turned.edit),
            },
      further,
    },
    acts: [
      ...options
        .filter(({ shown }) => !shown.disabled)
        .map(
          ({ option, leaves, shown }): FiltersAct => ({
            id: shown.id,
            kind: "set",
            handle,
            readOperands: () => toggle(option),
            focus: leaves ? GROUP_ID : null,
          }),
        ),
      ...(turned === null
        ? []
        : [{ ...turned, kind: "edit", focus: GROUP_ID } as const]),
      ...acts,
    ],
  };
};

/**
 * A choice's sets as checkboxes: any-of and none-of, each while it is
 * offered or stands. Pure.
 *
 * @param scene - The field, its records, its facet and the words.
 * @returns The sets, and what each control does.
 */
export default function presentSets(
  scene: FiltersScene<FieldOf<"choices">>,
): PresentedControls {
  const sets = (["isAny", "isNone"] as const).flatMap(
    (operator) => presentSet(scene, operator) ?? [],
  );
  return {
    controls: sets.map(({ control }) => control),
    acts: sets.flatMap(({ acts }) => acts),
  };
}
