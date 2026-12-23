import type { PredicateEdit } from "../query/index.js";
import { spellWireKey, spellWireValues } from "../wire/index.js";
import type {
  FilterControl,
  FilterScene,
  PresentedFilter,
  QuickFilter,
} from "./types.js";

/** Any record, those with a value, and those without, each with its message. */
const CHOICES = Object.freeze([
  { key: "any", asked: null, message: "presenceAny" },
  { key: "set", asked: true, message: "presenceSet" },
  { key: "unset", asked: false, message: "presenceUnset" },
] as const);

/**
 * A presence field's panel: whether a record holds a value, asked one way at
 * a time, or why it cannot be asked. Pure.
 *
 * @param scene - The filter, its conjuncts and the words.
 * @returns The choices, and what each does.
 */
export default function presentPresence({
  definition: { field },
  conjuncts,
  offered,
  messages,
  hasHref,
}: FilterScene<"presence">): PresentedFilter<
  Pick<
    Extract<QuickFilter, { readonly kind: "presence" }>,
    "kind" | "choices" | "emptyText"
  >
> {
  if (!offered.includes("isSet")) {
    return {
      words: { kind: "presence", choices: [], emptyText: messages.optionsNone },
      controls: [],
    };
  }
  const standing = conjuncts.find(({ ref }) => ref.operator === "isSet");
  const held = standing?.predicate.operands.at(0) ?? null;
  const editFor = (asked: boolean | null): PredicateEdit => ({
    remove: standing === undefined ? [] : [standing.ref],
    add:
      asked === null ? [] : [{ field, operator: "isSet", operands: [asked] }],
  });
  return {
    words: {
      kind: "presence",
      emptyText: null,
      choices: CHOICES.map(({ key, asked, message }) => ({
        id: `${field}:${key}`,
        label: messages[message],
        current: held === asked,
        name: hasHref ? spellWireKey(field, "isSet") : null,
        value: editFor(asked).add.flatMap(spellWireValues).join(""),
      })),
    },
    controls: CHOICES.map(
      ({ key, asked }): FilterControl => ({
        id: `${field}:${key}`,
        field,
        act: {
          kind: "command",
          command: { kind: "editPredicates", ...editFor(asked) },
          isListed: false,
        },
      }),
    ),
  };
}
