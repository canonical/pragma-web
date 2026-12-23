import {
  isRangeBound,
  type QueryBarOption,
  suggestOptions,
} from "../clauses/index.js";
import type { KeyPress } from "../keyboard/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import isSelectable from "./isSelectable.js";
import moveHighlight from "./moveHighlight.js";
import readOpeningText from "./readOpeningText.js";
import type {
  EditSession,
  QueryBarScope,
  QueryBarState,
  SuggestionList,
} from "./types.js";

/** How many options each key moves the highlight by, and if it goes round. */
const MOVES: ReadonlyMap<
  string,
  { readonly offset: number; readonly isRound: boolean }
> = new Map([
  ["ArrowDown", { offset: 1, isRound: true }],
  ["ArrowUp", { offset: -1, isRound: true }],
  ["PageDown", { offset: 10, isRound: false }],
  ["PageUp", { offset: -10, isRound: false }],
]);

/** A field whose values are options. */
type ChoicesField = Extract<
  SchemaFieldDefinition,
  { readonly kind: "choices" }
>;

/**
 * Create the suggestions under the entry that has focus: what they are, how
 * the list stands, and the keys it takes before the entry does.
 *
 * @note Impure: moves the highlight and the list, which the edit holds.
 *
 * @param scope - What the options are read from.
 * @param editing - The edit under way, which holds where the list hangs.
 * @returns The list.
 */
export default function createSuggestionList(
  scope: QueryBarScope,
  editing: EditSession,
): SuggestionList {
  const { schema, capabilities } = scope;

  /** The field whose values the open part takes one of, or null. */
  const readListedField = (): ChoicesField | null => {
    const { part, draft } = editing.read();
    if (part !== "value" || draft?.kind !== "predicate") return null;
    const definition = schema.findField(draft.field);
    return definition?.kind === "choices" ? definition : null;
  };

  const listOptions = (): readonly QueryBarOption[] => {
    if (editing.isSearchOnly()) return [];
    const words = scope.readWords();
    const open = editing.readOpen();
    const shared = { ...words, capabilities, facets: scope.readFacets() };
    if (open?.draft.kind !== "predicate") {
      const typed = editing.read().text;
      return suggestOptions({
        ...shared,
        part: "field",
        draft: null,
        typed,
        presets: [],
        presetFilter: typed,
      });
    }
    const { draft, part, typed } = open;
    // The value an edit opens with narrows no preset.
    const isOpening = typed === readOpeningText(draft, part, words);
    return suggestOptions({
      ...shared,
      part,
      draft,
      typed,
      presets: isRangeBound(draft) ? [] : scope.readPresets(draft.field),
      presetFilter: isOpening ? "" : typed,
    });
  };

  const findHighlighted = (): QueryBarOption | undefined => {
    const { highlighted } = editing.readList();
    return listOptions().find(
      (option) => option.id === highlighted && isSelectable(option),
    );
  };

  const read = (): QueryBarState["suggestions"] => {
    const { messages } = scope.readWords();
    const { at, isDismissed } = editing.readList();
    const open = at === "edit" ? editing.readOpen() : null;
    const isOnEntry = at === "entry" || open !== null;
    if (!isOnEntry || isDismissed || editing.isSearchOnly()) {
      return { status: "closed" };
    }
    const listedField = open === null ? null : readListedField();
    const footer = listedField !== null ? messages.multipleValuesHint : null;
    const options = listOptions().map(({ id, label, hint, current }) => ({
      id,
      label,
      hint: hint ?? null,
      current: current === true,
    }));
    const listed = {
      options,
      highlighted: findHighlighted()?.id ?? null,
      footer,
    };
    const isAwaited =
      listedField !== null &&
      listedField.options === undefined &&
      scope.readFacets().latest === null;
    if (isAwaited) {
      return {
        status: "loading",
        text: messages.loadingSuggestions,
        ...listed,
      };
    }
    if (options.length > 0) return { status: "open", ...listed };
    // A typed value has no list, so nothing is missing from it.
    return open !== null && (open.part !== "value" || listedField !== null)
      ? { status: "empty", text: messages.noSuggestions, footer }
      : { status: "closed" };
  };

  /** Down in a closed list opens it, on its first option unless Alt was held. */
  const open = (at: "entry" | "edit", { key, modified }: KeyPress): boolean => {
    const before = editing.readList();
    if (key !== "ArrowDown") return false;
    // A key can come before focus on its field is told, as just after a press.
    editing.moveList({ at, isDismissed: false });
    if (read().status === "closed") {
      editing.moveList(before);
      return false;
    }
    editing.moveList({
      highlighted: modified
        ? null
        : moveHighlight(listOptions(), null, 1, true),
    });
    return true;
  };

  return {
    read,
    listOptions,
    findHighlighted,
    isListedValue: () => readListedField() !== null,
    press: (at, press, onChoose) => {
      const { key, modified } = press;
      if (read().status === "closed") return open(at, press);
      if (key === "Escape") {
        editing.moveList({ isDismissed: true, highlighted: null });
        return true;
      }
      if (key === "Enter" || (key === "ArrowUp" && modified)) {
        const option = findHighlighted();
        if (option === undefined) return key === "ArrowUp";
        editing.moveList({ highlighted: null });
        onChoose(option.choice);
        return true;
      }
      const move = MOVES.get(key);
      if (move === undefined) return false;
      const from = findHighlighted()?.id ?? null;
      editing.moveList({
        highlighted: moveHighlight(
          listOptions(),
          from,
          move.offset,
          move.isRound,
        ),
      });
      return true;
    },
  };
}
