import { listChipClauses } from "../clauses/index.js";
import { type KeyPress, moveRovingStop } from "../keyboard/index.js";
import { ENTRY_ID } from "./constants.js";
import isSelectable from "./isSelectable.js";
import readClauseStop from "./readClauseStop.js";
import readStopItem from "./readStopItem.js";
import type { QueryBarParts } from "./types.js";

/** The pieces a key can move, and the keys of a chip's entry. */
type ControlKeysConfig = QueryBarParts & {
  readonly pressInEdit: (press: KeyPress) => boolean;
};

/**
 * Create what takes a key on any control of the bar: the open list first,
 * then the entry or the chip it was pressed on, then the arrows between
 * them.
 *
 * @note Impure: writes the query, moves the edit and announces.
 *
 * @param config - The pieces of the bar.
 * @returns What takes a key: true when the bar did.
 */
export default function createControlKeys({
  scope,
  editing,
  list,
  clause,
  chips,
  view,
  pressInEdit,
}: ControlKeysConfig): (controlId: string, press: KeyPress) => boolean {
  const { group } = scope;

  const typeText = (text: string): void =>
    editing.dispatch({ type: "typeText", text });
  const moveStop = (item: string): void =>
    editing.dispatch({ type: "moveStop", item });

  /** Apply what is typed as the search, and say what became of it. */
  const search = (typed: string, applied: string): boolean => {
    const refusals = group.setSearch(typed);
    if (refusals.length > 0) {
      scope.sayRefusals(refusals);
      return false;
    }
    const { messages } = scope.readWords();
    if (typed === "") {
      scope.sayClause("clauseRemoved", messages.searchClause(applied));
    } else {
      scope.sayClause(
        applied === "" ? "clauseAdded" : "clauseChanged",
        messages.searchClause(typed),
      );
    }
    return true;
  };

  /** Enter in the bar's entry: a field typed whole, or a search. */
  const submitText = (): boolean => {
    const typed = editing.read().text.trim();
    const applied = group.state.get().slice.search ?? "";
    if (typed === "" && !(editing.isSearchOnly() && applied !== ""))
      return false;
    const wanted = typed.toLocaleLowerCase();
    const field = list
      .listOptions()
      .find(
        (option) =>
          isSelectable(option) && option.label.toLocaleLowerCase() === wanted,
      );
    if (field !== undefined) {
      clause.choose(field.choice);
      return true;
    }
    if (typed !== applied && !search(typed, applied)) return true;
    // Narrow, no chip shows the search, so the entry keeps it.
    typeText(editing.isSearchOnly() ? typed : "");
    return true;
  };

  const pressInText = ({ key }: KeyPress): boolean => {
    if (key === "Enter") return submitText();
    if (
      key !== "Backspace" ||
      editing.read().text !== "" ||
      editing.isSearchOnly()
    ) {
      return false;
    }
    const last = listChipClauses(group.state.get()).at(-1);
    if (last === undefined) return false;
    moveStop(readStopItem(last));
    return true;
  };

  /** The arrows, between the chips and the entry after them. */
  const rove = (press: KeyPress): boolean => {
    if (editing.isSearchOnly()) return false;
    const stops = new Map<string, string>(
      view.listClauses().map((one) => [readClauseStop(one), readStopItem(one)]),
    );
    stops.set(ENTRY_ID, ENTRY_ID);
    const active = view.findControl(editing.read().activeItem) ?? ENTRY_ID;
    const next = moveRovingStop([...stops.keys()], active, press);
    const item = next === null ? undefined : stops.get(next);
    if (item === undefined) return false;
    moveStop(item);
    return true;
  };

  const pressOnChip = (clauseId: string, press: KeyPress): boolean => {
    const { key, modified } = press;
    if (key === "Delete" || key === "Backspace") {
      chips.remove(clauseId);
      return true;
    }
    if (key === "Escape") {
      moveStop(ENTRY_ID);
      return true;
    }
    if (key.length === 1 && key !== " " && !modified) {
      // A character on a chip is typed in the entry.
      moveStop(ENTRY_ID);
      typeText(editing.read().text + key);
      return true;
    }
    return rove(press);
  };

  return (controlId, press) => {
    if (press.composing) return false;
    const control = view.locate(controlId);
    if (control.kind === "other") return false;
    if (control.kind === "entry") {
      return (
        list.press(control.kind, press, clause.choose) ||
        pressInText(press) ||
        rove(press)
      );
    }
    if (control.kind === "edit") {
      return (
        list.press(control.kind, press, clause.choose) || pressInEdit(press)
      );
    }
    return pressOnChip(control.clause.id, press);
  };
}
