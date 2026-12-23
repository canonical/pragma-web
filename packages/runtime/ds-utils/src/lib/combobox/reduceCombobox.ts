import findLanding from "../findLanding.js";
import { CLOSED_COMBOBOX } from "./constants.js";
import type {
  ComboboxEvent,
  ComboboxList,
  ComboboxState,
  ComboboxStep,
  ListOption,
} from "./types.js";

/** Where a key moves the active option. */
type Move = { readonly delta: number; readonly isRound: boolean };

const MOVES: ReadonlyMap<string, Move> = new Map([
  ["ArrowDown", { delta: 1, isRound: true }],
  ["ArrowUp", { delta: -1, isRound: true }],
  ["PageDown", { delta: 10, isRound: false }],
  ["PageUp", { delta: -10, isRound: false }],
]);

/** The keys that move the caret in the text. */
const CARET_KEYS: ReadonlySet<string> = new Set([
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
]);

const isEnabled = ({ disabled }: ListOption): boolean => !disabled;

/**
 * Find the option a move leads to, by id, or null where none is enabled. With
 * no option active, the move enters the list at the end it comes from, and
 * passes over actions unless they are all there is.
 */
const findMoveId = (
  options: readonly ListOption[],
  activeId: string | null,
  { delta, isRound }: Move,
): string | null => {
  const activeIndex = options.findIndex(({ id }) => id === activeId);
  const from = activeIndex === -1 && delta < 0 ? options.length : activeIndex;
  const find = (isAccepted: (option: ListOption) => boolean) =>
    findLanding(options, isAccepted, from, delta, isRound);
  const value =
    activeIndex === -1
      ? find((option) => isEnabled(option) && !option.isAction)
      : undefined;
  return (value ?? find(isEnabled))?.id ?? null;
};

/** Keep the state object when the next one says the same. */
const settleState = (
  state: ComboboxState,
  next: ComboboxState,
): ComboboxState =>
  state.isOpen === next.isOpen && state.activeId === next.activeId
    ? state
    : next;

/**
 * Choose an option: the list stays open on an action, or where several options
 * can be selected, and closes otherwise.
 */
const chooseOption = (
  state: ComboboxState,
  { id, isAction }: ListOption,
  isMultiple: boolean | undefined,
): Omit<ComboboxStep, "isTaken"> => ({
  state:
    isMultiple || isAction
      ? settleState(state, { isOpen: true, activeId: id })
      : settleState(state, CLOSED_COMBOBOX),
  chosenId: id,
});

/** Move a combobox by one key press. */
const reducePress = (
  state: ComboboxState,
  press: Extract<ComboboxEvent, { type: "press" }>["press"],
  { options, isMultiple }: ComboboxList,
): ComboboxStep => {
  const { key } = press;
  const leaveKey = (next = state): ComboboxStep => ({
    state: settleState(state, next),
    chosenId: null,
    isTaken: false,
  });
  const takeKey = (next: ComboboxState): ComboboxStep => ({
    ...leaveKey(next),
    isTaken: true,
  });

  // Safari ends a composition before the Enter that confirms it, and marks
  // that key 229.
  if (press.isComposing || press.keyCode === 229) return leaveKey();
  // The caret moves, so the text is what is pointed at again. That holds for
  // a selection or a move by word too.
  const isTextArrow =
    (press.shiftKey || press.metaKey) &&
    (key === "ArrowDown" || key === "ArrowUp");
  if (CARET_KEYS.has(key) || isTextArrow) {
    return leaveKey({ ...state, activeId: null });
  }
  if (press.shiftKey || press.ctrlKey || press.metaKey) return leaveKey();
  if (press.altKey) {
    if (key === "ArrowDown") {
      return takeKey(state.isOpen ? state : { isOpen: true, activeId: null });
    }
    return key === "ArrowUp" && state.isOpen
      ? takeKey(CLOSED_COMBOBOX)
      : leaveKey();
  }

  const move = MOVES.get(key);
  if (move !== undefined && (state.isOpen || move.isRound)) {
    const activeId = findMoveId(options, state.activeId, move);
    return takeKey({ isOpen: true, activeId });
  }
  if (!state.isOpen) return leaveKey();
  if (key === "Escape") return takeKey(CLOSED_COMBOBOX);
  const active = options.find(({ id }) => id === state.activeId);
  return key === "Enter" && active !== undefined && isEnabled(active)
    ? { ...chooseOption(state, active, isMultiple), isTaken: true }
    : leaveKey();
};

/**
 * Move a combobox by one event.
 *
 * The text field keeps focus throughout, so its keys drive the list:
 *
 * - Down and Up open a closed list on its first or last option, and go round
 *   in an open one. Page Down and Page Up move by ten and stop at the ends.
 * - Enter chooses the active option. Escape closes the list.
 * - Alt+Down opens the list with no option active. Alt+Up closes it.
 * - Left, Right, Home and End move the caret, and clear the active option. So
 *   do Up and Down with Shift or Command.
 *
 * Every other key is left to the browser, and so are Enter and Escape when
 * there is nothing to choose or close. So is any key with Shift, Control or
 * Meta, and any key an input method is composing with.
 *
 * A move passes over disabled options, and goes on from the place of an active
 * option that has become disabled. An active option that has left the list has
 * no place in it, so the next move starts at an end.
 *
 * With no option active, a move passes over actions too, so the first Down and
 * Enter choose a value. From an active option, a move reaches them. Choosing an
 * action leaves the list open on it.
 *
 * @param state - The state the last event left, at first `CLOSED_COMBOBOX`
 * @param event - What happened
 * @param list - The options as drawn now, and whether several can be chosen
 * @returns The next state, the option chosen, and whether the key was taken
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export default function reduceCombobox(
  state: ComboboxState,
  event: ComboboxEvent,
  list: ComboboxList,
): ComboboxStep {
  const moveTo = (next: ComboboxState): ComboboxStep => ({
    state: settleState(state, next),
    chosenId: null,
    isTaken: false,
  });
  const findEnabled = (id: string | null): ListOption | undefined =>
    list.options.find((option) => option.id === id && isEnabled(option));

  switch (event.type) {
    case "press":
      return reducePress(state, event.press, list);
    case "edit":
    case "open":
      return moveTo({ isOpen: true, activeId: null });
    case "point": {
      // The pointer can still move over a list that has just closed.
      const isPointed = state.isOpen && findEnabled(event.id) !== undefined;
      return moveTo({ ...state, activeId: isPointed ? event.id : null });
    }
    case "choose": {
      const option = findEnabled(event.id);
      return option === undefined
        ? moveTo(state)
        : { ...chooseOption(state, option, list.isMultiple), isTaken: false };
    }
    case "close":
      return moveTo(CLOSED_COMBOBOX);
  }
}
