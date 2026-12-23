import { assertInvariant } from "../assertion/index.js";
import {
  findMissingPart,
  type QueryBarChoice,
  type QueryBarPart,
  readChoiceField,
  readDraftOperator,
  readPredicateDraft,
  readTypedOperator,
  resolveTypedSymbol,
  speakClause,
  writeChoice,
} from "../clauses/index.js";
import { arePredicatesEqual } from "../query/index.js";
import { ENTRY_ID } from "./constants.js";
import findStandingDraft from "./findStandingDraft.js";
import readOpeningText from "./readOpeningText.js";
import readPredicate from "./readPredicate.js";
import readTypedDraft from "./readTypedDraft.js";
import readValueEdit from "./readValueEdit.js";
import type {
  ClauseEdit,
  CommitWay,
  EditSession,
  PredicateDraft,
  QueryBarScope,
  SuggestionList,
} from "./types.js";

/**
 * An edit left without a value, with the ones it held: a value part that
 * opened empty and was left unpicked loses nothing.
 */
const restoreHeld = (draft: PredicateDraft): PredicateDraft => {
  const { origin } = draft;
  return origin === null ||
    draft.operands.length > 0 ||
    origin.ref.field !== draft.field
    ? draft
    : { ...draft, operands: origin.held.operands };
};

/** Whether a clause holds all it needs to apply, its held values included. */
const isComplete = (draft: PredicateDraft): boolean =>
  findMissingPart(restoreHeld(draft)) === null;

/**
 * Create the open clause: what choosing and typing write into it, how it
 * commits to the query or is dropped, and what is said of it.
 *
 * @note Impure: writes the query, moves the edit and announces.
 *
 * @param scope - The query group, the words and the voice.
 * @param editing - The edit under way.
 * @param list - The suggestions, which typed text is read by.
 * @returns The clause's edit.
 */
export default function createClauseEdit(
  scope: QueryBarScope,
  editing: EditSession,
  list: SuggestionList,
): ClauseEdit {
  const { group, schema, capabilities } = scope;

  const speak = (draft: PredicateDraft): string => {
    const { names, messages } = scope.readWords();
    return speakClause(draft, schema, names, messages);
  };

  /** A bound a symbol widened to is said, since `>` reads as at least. */
  const sayWidened = (reading: {
    readonly operator: string;
    readonly widened: boolean;
  }): void => {
    if (!reading.widened) return;
    const { messages } = scope.readWords();
    scope.say(
      reading.operator === "gte"
        ? messages.readAsAtLeast
        : messages.readAsAtMost,
    );
  };

  const markInvalid = (reason: string): void => {
    const { messages } = scope.readWords();
    editing.dispatch({ type: "invalid", reason });
    scope.say(
      messages.filterRefused({
        reasons: [messages.clauseInvalid(reason)],
        retained: editing.read().draft?.origin !== null,
      }),
    );
  };

  const openPart = (draft: PredicateDraft, part: QueryBarPart): void =>
    editing.dispatch({
      type: "edit",
      draft,
      part,
      typed: readOpeningText(draft, part, scope.readWords()),
    });

  const openValue: ClauseEdit["openValue"] = (draft, typed) =>
    editing.dispatch({
      type: "edit",
      draft: readValueEdit(draft, schema),
      part: "value",
      typed,
    });

  const write: ClauseEdit["write"] = (draft) => {
    const { origin } = draft;
    const predicate = readPredicate(draft);
    if (origin === null) return group.addPredicate(predicate);
    return origin.ref.field === predicate.field &&
      origin.ref.operator === predicate.operator
      ? group.setPredicate(predicate, origin.ref.nth)
      : group.editPredicates({ remove: [origin.ref], add: [predicate] });
  };

  /** Close the clause onto its chip, or onto the entry where it has none. */
  const close = (
    item: string | null,
    draft: PredicateDraft,
    way: CommitWay,
  ): void => {
    editing.dispatch(
      item === null
        ? { type: "close", item: ENTRY_ID, focus: null }
        : {
            type: "close",
            item,
            focus: way === "enter" ? editing.read().part : null,
            operator: readDraftOperator(draft),
          },
    );
    if (item !== null && (way === "forward" || way === "backward")) {
      editing.wish({ kind: "beyond", direction: way });
    }
  };

  const drop = (way: CommitWay): void => {
    const draft = assertInvariant(
      readPredicateDraft(editing.read().draft),
      "only an open clause is dropped",
    );
    close(draft.origin?.id ?? null, draft, way);
  };

  const commit: ClauseEdit["commit"] = (picked, way) => {
    const draft = restoreHeld(picked);
    const { origin } = draft;
    if (!isComplete(draft)) {
      drop(way);
      return;
    }
    const predicate = readPredicate(draft);
    if (origin !== null && arePredicatesEqual(origin.held, predicate)) {
      close(origin.id, draft, way);
      return;
    }
    // The query holds it already: nothing is added, and nothing said.
    if (origin === null && findStandingDraft(group.state.get(), predicate)) {
      close(null, draft, way);
      return;
    }
    const refusals = write(draft);
    if (refusals.length > 0) {
      if (way === "blur") {
        scope.sayRefusals(refusals);
        drop(way);
      } else {
        markInvalid(refusals.map(({ reason }) => reason).join("; "));
      }
      return;
    }
    scope.sayClause(
      origin === null ? "clauseAdded" : "clauseChanged",
      speak(draft),
    );
    // Gone already where the page rewrote the query as it was told.
    const applied = findStandingDraft(group.state.get(), predicate)?.origin;
    close(origin === null ? null : (applied?.id ?? null), draft, way);
  };

  const readTyped: ClauseEdit["readTyped"] = (draft, part, typed) =>
    readTypedDraft({
      draft,
      part,
      typed,
      options: list.listOptions(),
      words: scope.readWords(),
      capabilities,
    });

  /** Begin a clause on the field chosen in the bar's own entry. */
  const begin = (choice: QueryBarChoice): void => {
    const field = assertInvariant(
      readChoiceField(choice),
      "the bar's entry offers fields alone",
    );
    openPart(
      { kind: "predicate", origin: null, field, operator: null, operands: [] },
      "operator",
    );
  };

  return {
    openPart,
    openValue,
    isComplete,
    commit,
    write,
    markInvalid,
    readTyped,
    cancel: () => drop("enter"),
    choose: (choice) => {
      const held = readPredicateDraft(editing.read().draft);
      if (held === null) {
        begin(choice);
        return;
      }
      const draft = writeChoice(held, choice, schema, capabilities);
      if (choice.kind === "value") {
        // Another value may follow, so the clause stays open.
        openPart(draft, "value");
        scope.say(scope.readWords().messages.valuePicked(speak(draft)));
        return;
      }
      const missing = findMissingPart(draft);
      if (missing === null) commit(draft, "enter");
      else openPart(draft, missing);
    },
    end: ({ takesHighlighted } = { takesHighlighted: false }) => {
      const open = editing.readOpen();
      if (open?.draft.kind !== "predicate") return;
      const { draft, part, typed } = open;
      const option = takesHighlighted ? list.findHighlighted() : undefined;
      const result =
        option === undefined
          ? readTyped(draft, part, typed)
          : writeChoice(draft, option.choice, schema, capabilities);
      if ("reason" in result) drop("blur");
      else commit(result, "blur");
    },
    settleOperator: (draft, typed) => {
      const reading = resolveTypedSymbol(
        typed.trim(),
        scope.listOffered(draft.field),
      );
      if (reading === null) return null;
      sayWidened(reading);
      const { operator } = reading;
      return writeChoice(
        draft,
        { kind: "operator", operator, operands: null },
        schema,
        capabilities,
      );
    },
    typePart: (text) => {
      const { draft, part } = editing.read();
      const reading =
        part === "operator" && draft?.kind === "predicate"
          ? readTypedOperator(text, scope.listOffered(draft.field))
          : null;
      if (reading === null || draft?.kind !== "predicate") {
        editing.dispatch({ type: "typePart", text });
        return;
      }
      sayWidened(reading);
      const { operator, rest } = reading;
      const next = writeChoice(
        draft,
        { kind: "operator", operator, operands: null },
        schema,
        capabilities,
      );
      openValue(next, rest);
    },
  };
}
