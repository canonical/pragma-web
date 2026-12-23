import { assertInvariant } from "../assertion/index.js";
import {
  canTakeEntry,
  DRAFT_ID,
  listChipClauses,
  nameRefused,
  type QueryBarDraft,
  type QueryClause,
  type QueryRangeClause,
  type QueryRefusedClause,
  readDraftId,
  readOpenEntry,
  readPredicateDraft,
  readRangeBound,
  speakClause,
  speakRange,
} from "../clauses/index.js";
import type { Predicate } from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";
import { ENTRY_ID } from "./constants.js";
import findStandingDraft from "./findStandingDraft.js";
import isSameClause from "./isSameClause.js";
import readAppliedDraft from "./readAppliedDraft.js";
import readContradictionId from "./readContradictionId.js";
import readStopItem from "./readStopItem.js";
import readValueEdit from "./readValueEdit.js";
import type {
  ChipCommands,
  ClauseEdit,
  EditSession,
  LocatedPart,
  PredicateDraft,
  QueryBarScope,
} from "./types.js";

/**
 * Create what the chips' controls do: edit a part, remove a clause, merge
 * clauses that conflict and clear them all. Each ends the clause another
 * chip has open first, as focus leaving it would.
 *
 * @note Impure: writes the query, moves the edit and announces.
 *
 * @param scope - The query group, the words and the voice.
 * @param editing - The edit under way.
 * @param clause - The open clause's edit.
 * @returns The commands.
 */
export default function createChipCommands(
  scope: QueryBarScope,
  editing: EditSession,
  clause: ClauseEdit,
): ChipCommands {
  const { group, schema, host } = scope;

  const listClauses = (): readonly QueryClause[] =>
    listChipClauses(group.state.get());
  const findStanding = (asked: Predicate) =>
    findStandingDraft(group.state.get(), asked);
  const findClause = (id: string): QueryClause =>
    assertInvariant(
      listClauses().find((one) => one.id === id),
      `no clause "${id}" stands`,
    );

  /**
   * End another clause's edit, which may move the one pressed: it is found
   * again by what it asks. Undefined where the page took it away meanwhile.
   */
  const endOther = (pressed: QueryBarDraft): QueryBarDraft | undefined => {
    const { draft } = editing.read();
    if (draft === null || isSameClause(draft, pressed)) return pressed;
    clause.end();
    if (pressed.kind === "search") return pressed;
    const { held } = assertInvariant(pressed.origin, "a chip's clause applies");
    return findStanding(held);
  };

  /** Remove a chip; the stop moves to the one that takes its place. */
  const removeChip = (
    id: string,
    spoken: string,
    run: () => readonly SourceRefusal[],
  ): void => {
    const index = listClauses().findIndex((one) => one.id === id);
    const refusals = run();
    if (refusals.length > 0) {
      scope.sayRefusals(refusals);
      return;
    }
    const rest = listClauses();
    const next = rest.at(index) ?? rest.at(index - 1);
    scope.sayClause("clauseRemoved", spoken);
    editing.dispatch({
      type: "close",
      item: next === undefined ? ENTRY_ID : readStopItem(next),
      focus: null,
    });
  };

  const removeRange = (pressed: QueryRangeClause): void => {
    const { draft } = editing.read();
    if (draft !== null && readDraftId(draft) !== pressed.id) clause.end();
    // Ending another clause may have split the range into two chips.
    const lower = readPredicateDraft(findStanding(pressed.lower))?.origin;
    const upper = readPredicateDraft(findStanding(pressed.upper))?.origin;
    if (!lower || !upper) return;
    const { names, messages } = scope.readWords();
    removeChip(
      lower.id,
      speakRange(pressed.lower, pressed.upper, schema, names, messages),
      () => group.editPredicates({ remove: [lower.ref, upper.ref], add: [] }),
    );
  };

  const removeRefused = ({ id, issue }: QueryRefusedClause): void => {
    if (editing.read().draft !== null) clause.end();
    // What the ended clause wrote may have replaced the refused one.
    if (!listClauses().some((one) => one.id === id)) return;
    const { names, messages } = scope.readWords();
    removeChip(id, nameRefused(issue, names, messages), () => {
      host.clearRefused(issue.parameter);
      return [];
    });
  };

  const editDraft = ({ part: { part } }: LocatedPart): void => {
    const { draft, part: open, typed } = readOpenEntry(editing.read());
    const read = clause.readTyped(draft, open, typed);
    const next = "reason" in read ? draft : read;
    if (canTakeEntry(next, part)) clause.openPart(next, part);
  };

  /** The open clause with what is typed, or null while none is open. */
  const readOpenDraft = (): PredicateDraft | null => {
    const open = editing.readOpen();
    if (open?.draft.kind !== "predicate") return null;
    const read = clause.readTyped(open.draft, open.part, open.typed);
    return "reason" in read ? open.draft : read;
  };

  const editApplied = ({ clause: { id }, part }: LocatedPart): void => {
    const pressed = findClause(id);
    if (pressed.kind === "refused") return;
    const isUpper = part.id === `${id}:upper`;
    const applied = endOther(
      pressed.kind === "range"
        ? readRangeBound(
            pressed,
            isUpper ? 1 : 0,
            isUpper ? pressed.upper : pressed.lower,
          )
        : readAppliedDraft(pressed),
    );
    if (applied === undefined) return;
    if (applied.kind === "search") {
      // The search is edited where it was typed.
      editing.dispatch({ type: "close", item: ENTRY_ID, focus: null });
      editing.dispatch({ type: "typeText", text: applied.text });
      return;
    }
    // Any other clause ended above, so one still open is the one pressed.
    const open = readOpenDraft();
    const at = pressed.kind === "range" ? "value" : part.part;
    const next =
      open ?? (at === "value" ? readValueEdit(applied, schema) : applied);
    if (canTakeEntry(next, at)) clause.openPart(next, at);
  };

  return {
    edit: (located) => {
      if (located.clause.id === DRAFT_ID) editDraft(located);
      else editApplied(located);
    },
    remove: (id) => {
      if (id === DRAFT_ID) {
        clause.cancel();
        return;
      }
      const pressed = findClause(id);
      if (pressed.kind === "refused") {
        removeRefused(pressed);
        return;
      }
      if (pressed.kind === "range") {
        removeRange(pressed);
        return;
      }
      const applied = endOther(readAppliedDraft(pressed));
      if (applied === undefined) return;
      const origin = assertInvariant(applied.origin, "a chip's clause applies");
      const { names, messages } = scope.readWords();
      removeChip(
        origin.id,
        speakClause(applied, schema, names, messages),
        () =>
          origin.ref === null
            ? group.setSearch("")
            : group.removePredicate(origin.ref),
      );
    },
    merge: (id) => {
      if (editing.read().draft !== null) clause.end();
      const contradiction = scope
        .listContradictions()
        .find((one) => readContradictionId(one) === id);
      const edit = contradiction?.merge ?? null;
      if (contradiction === undefined || edit === null) return;
      const refusals = group.editPredicates(edit);
      if (refusals.length > 0) {
        scope.sayRefusals(refusals);
        return;
      }
      const { names, messages } = scope.readWords();
      const label = names.readFieldLabel(contradiction.field);
      scope.outcome.say((count) =>
        messages.clausesMerged({ label, count, noun: names.noun }),
      );
      const added = assertInvariant(edit.add.at(0), "a merge adds a clause");
      // Gone already where the page rewrote the query as it was told.
      const merged = findStanding(added)?.origin;
      editing.dispatch(
        merged
          ? { type: "close", item: merged.id, focus: "field" }
          : { type: "close", item: ENTRY_ID, focus: null },
      );
    },
    clear: () => {
      const refusals = group.clear(["filter", "search"]);
      if (refusals.length > 0) {
        scope.sayRefusals(refusals);
        return;
      }
      const { names, messages } = scope.readWords();
      scope.outcome.say((count) =>
        messages.queryCleared({ count, noun: names.noun }),
      );
      editing.dispatch({ type: "close", item: ENTRY_ID, focus: null });
      editing.dispatch({ type: "typeText", text: "" });
    },
  };
}
