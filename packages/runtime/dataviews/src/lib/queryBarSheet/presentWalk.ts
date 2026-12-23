import { readEntryFormat } from "../clauses/index.js";
import type { ScopeWords } from "../machine/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { INPUT_ID, LIST_ID, WALK_ID } from "./constants.js";
import type { FilterWalkState, SheetWalk, WalkOption } from "./types.js";

/** What a step is presented from, beside where the walk stands. */
type WalkScene = Omit<ScopeWords, "schema"> & {
  /** The field chosen, or undefined before one is. */
  readonly definition: SchemaFieldDefinition | undefined;
  readonly options: readonly WalkOption[];
  /** The step in words. */
  readonly label: string;
  readonly tabStop: string;
  /** Whether the step takes a typed value. */
  readonly isTyped: boolean;
  readonly isLoading: boolean;
};

/**
 * "Add filter" as data: the button that starts it, or its step with every word
 * that one needs. Pure.
 *
 * @param walk - Where it stands.
 * @param scene - The step's options and words.
 * @returns The walk as it shows.
 */
export default function presentWalk(
  { step, typed, invalid }: FilterWalkState,
  scene: WalkScene,
): SheetWalk {
  if (step === "closed") return { step, id: WALK_ID };
  const { definition, options, label, messages, names, isLoading } = scene;
  if (scene.isTyped && definition !== undefined) {
    const format = readEntryFormat(definition, "value", typed, messages);
    return {
      step,
      label,
      fault: invalid,
      kind: "input",
      id: INPUT_ID,
      inputLabel: messages.clauseValue(names.readFieldLabel(definition.field)),
      value: typed,
      format: format.formatDescription ?? null,
      template: format.template ?? null,
    };
  }
  const reason = isLoading
    ? messages.loadingSuggestions
    : messages.noSuggestions;
  return {
    step,
    label,
    fault: invalid,
    kind: "list",
    id: LIST_ID,
    multiple: step === "value",
    options: options.map(({ id, option, selected }) => ({
      id,
      label: option.label,
      hint: option.hint ?? null,
      name: [option.label, option.hint].filter(Boolean).join(", "),
      selected,
    })),
    loading: isLoading,
    emptyText: options.length === 0 ? reason : null,
    tabStop: scene.tabStop,
  };
}
