import { assertInvariant } from "../assertion/index.js";
import {
  canTakeEntry,
  findNextPart,
  isRangeBound,
  listChipClauses,
  type QueryBarOption,
  type QueryBarPart,
  type QueryRangeClause,
  readOpenEntry,
  readPredicateDraft,
  speakClause,
  writeChoice,
} from "../clauses/index.js";
import type { KeyPress } from "../keyboard/index.js";
import { arePredicatesEqual } from "../query/index.js";
import { ENTRY_ID } from "./constants.js";
import findSpelledOption from "./findSpelledOption.js";
import findStandingDraft from "./findStandingDraft.js";
import isSelectable from "./isSelectable.js";
import readPredicate from "./readPredicate.js";
import readValueEdit from "./readValueEdit.js";
import type {
  ClauseEdit,
  EditSession,
  PredicateDraft,
  QueryBarScope,
  SuggestionList,
} from "./types.js";

/** The part an entry moves to, or null past either end. A bound has one. */
const findNextPartOf = (
  draft: PredicateDraft,
  part: QueryBarPart,
  isBackward: boolean,
): QueryBarPart | null =>
  isRangeBound(draft) ? null : findNextPart(draft, part, isBackward);

/**
 * Create the keys of a chip's entry: Enter takes what is typed or chosen,
 * Tab and Shift+Tab walk the clause's parts and out of the bar, Space takes
 * the last value of a list, and Escape drops the edit.
 *
 * @note Impure: writes the query, moves the edit and announces.
 *
 * @param scope - The query group and the words.
 * @param editing - The edit under way.
 * @param list - The suggestions, whose highlighted option a key takes.
 * @param clause - The open clause's edit.
 * @returns What takes a key: true when it was the entry's.
 */
export default function createEntryKeys(
  scope: QueryBarScope,
  editing: EditSession,
  list: SuggestionList,
  clause: ClauseEdit,
): (press: KeyPress) => boolean {
  const { group, schema, capabilities } = scope;

  const choose = (draft: PredicateDraft, option: QueryBarOption) =>
    writeChoice(draft, option.choice, schema, capabilities);

  /** Open a part; a value part opens ready to be replaced. */
  const openNext = (draft: PredicateDraft, part: QueryBarPart): void =>
    clause.openPart(
      part === "value" ? readValueEdit(draft, schema) : draft,
      part,
    );

  /** The option typed text narrows to: spelled whole, or the first left. */
  const findNarrowed = (typed: string): QueryBarOption | undefined => {
    const options = list.listOptions().filter(({ disabled }) => !disabled);
    return (
      findSpelledOption(options, typed) ??
      options.find(({ choice }) => choice.kind !== "preset") ??
      options.at(0)
    );
  };

  /** Whether the open part is chosen from a list, not typed. */
  const isListedPart = (part: QueryBarPart): boolean =>
    part === "field" || part === "operator" || list.isListedValue();

  const enterPart = (): void => {
    const { draft, part, typed } = readOpenEntry(editing.read());
    const isTyped = typed.trim() !== "";
    const settled =
      part === "operator" && isTyped
        ? clause.settleOperator(draft, typed)
        : null;
    if (settled !== null) {
      clause.openValue(settled, "");
      return;
    }
    const isListed = isListedPart(part);
    const takesFirst =
      isTyped || (part === "operator" && draft.origin === null);
    const first = isListed && takesFirst ? findNarrowed(typed) : undefined;
    if (first?.current === true) {
      // Held already: on to the next part, or done.
      const next = findNextPartOf(draft, part, false);
      if (next === null) clause.commit(draft, "enter");
      else openNext(draft, next);
      return;
    }
    if (first !== undefined) {
      clause.choose(first.choice);
      return;
    }
    if (isListed && isTyped) return;
    const read = clause.readTyped(draft, part, typed);
    if ("reason" in read) clause.markInvalid(read.reason);
    else if (clause.isComplete(read)) clause.commit(read, "enter");
  };

  /** Tab between a range's bounds, the one it leaves written first. */
  const moveToOtherBound = (draft: PredicateDraft, isUpper: boolean): void => {
    const origin = assertInvariant(draft.origin, "a bound edits a clause");
    const range = assertInvariant(
      listChipClauses(group.state.get()).find(
        (one): one is QueryRangeClause => one.id === origin.id,
      ),
      "an open bound's range stands",
    );
    const other = isUpper ? range.upper : range.lower;
    if (!arePredicatesEqual(origin.held, readPredicate(draft))) {
      const refusals = clause.write(draft);
      if (refusals.length > 0) {
        clause.markInvalid(refusals.map(({ reason }) => reason).join("; "));
        return;
      }
      const { names, messages } = scope.readWords();
      scope.sayClause(
        "clauseChanged",
        speakClause(draft, schema, names, messages),
      );
    }
    const next = readPredicateDraft(
      findStandingDraft(group.state.get(), other),
    );
    // Gone already where the page rewrote the query as it was told.
    if (next === null) clause.cancel();
    else clause.openPart(next, "value");
  };

  /** What Tab leaves the part with, or why it cannot be read. */
  const readLeft = (): PredicateDraft | { readonly reason: string } => {
    const { draft, part, typed } = readOpenEntry(editing.read());
    const highlighted = list.findHighlighted();
    if (highlighted !== undefined) return choose(draft, highlighted);
    if (!isListedPart(part) || typed.trim() === "") {
      return clause.readTyped(draft, part, typed);
    }
    const settled =
      part === "operator" ? clause.settleOperator(draft, typed) : null;
    if (settled !== null) return settled;
    const narrowed = findNarrowed(typed);
    if (narrowed === undefined) {
      return { reason: scope.readWords().messages.noSuggestions };
    }
    return narrowed.current === true ? draft : choose(draft, narrowed);
  };

  const moveAcross = (isBackward: boolean): void => {
    const { draft, part } = readOpenEntry(editing.read());
    const offered = list.listOptions();
    const isListed = isListedPart(part);
    const left = readLeft();
    const isUnread = "reason" in left;
    const isLower = draft.origin?.ref.operator === "gte";
    const isToBound = isRangeBound(draft) && isLower !== isBackward;
    // A value half typed is dropped on the way to another part of the clause.
    const isLast = findNextPartOf(draft, part, isBackward) === null;
    if (isUnread && (isListed || isToBound || isLast)) {
      clause.markInvalid(left.reason);
      return;
    }
    let next = isUnread ? draft : left;
    if (isToBound) {
      moveToOtherBound(next, isLower);
      return;
    }
    if (part === "operator" && next.operator === null && !isBackward) {
      next = choose(
        next,
        assertInvariant(
          offered.find(isSelectable),
          "a field in the bar has an operator",
        ),
      );
    }
    const target = findNextPartOf(next, part, isBackward);
    if (target === null) {
      clause.commit(next, isBackward ? "backward" : "forward");
      return;
    }
    if (!canTakeEntry(next, target)) {
      // Back from a clause's first operator is back to typing its field.
      const { names } = scope.readWords();
      editing.dispatch({ type: "close", item: ENTRY_ID, focus: null });
      editing.dispatch({
        type: "typeText",
        text: names.readFieldLabel(next.field),
      });
      return;
    }
    openNext(next, target);
  };

  return ({ key, shift }) => {
    if (key === "Escape") clause.cancel();
    else if (key === "Enter") enterPart();
    else if (key === "Tab") moveAcross(shift);
    else if (key === " " && list.isListedValue()) {
      const option = list.findHighlighted();
      if (option === undefined) return false;
      clause.commit(
        choose(readOpenEntry(editing.read()).draft, option),
        "enter",
      );
    } else return false;
    return true;
  };
}
