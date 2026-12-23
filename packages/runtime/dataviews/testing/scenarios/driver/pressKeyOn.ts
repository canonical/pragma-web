import { fireEvent } from "@testing-library/dom";
import findFocused from "./findFocused.js";
import keepPage from "./keepPage.js";
import listRadioGroup from "./listRadioGroup.js";
import listTabStops from "./listTabStops.js";
import submitByEnter from "./submitByEnter.js";
import type { FieldEditor, Flush, PressedKey } from "./types.js";

/** The inputs that take no text: a key ticks them, or does nothing. */
const TOGGLES = "[type=checkbox], [type=radio]";

/** What Enter presses, as the key goes down. */
const PRESSED_BY_ENTER = "button, summary, a[href]";

/** What Space presses, as the key comes up. */
const PRESSED_BY_SPACE = `button, summary, ${TOGGLES}`;

/** How far each arrow goes through a group of radios. */
const RADIO_STEPS: Readonly<Record<string, number>> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

/** Tick the radio of the same group an arrow leads to, round either end. */
const moveRadio = (from: HTMLInputElement, step: number, flush: Flush) => {
  const group = listRadioGroup(from);
  const next = group.at((group.indexOf(from) + step) % group.length);
  if (next === undefined || next === from) return;
  flush(() => next.focus());
  flush(() => fireEvent.click(next));
};

/** Move the focus one tab stop on, or back; past either end, off the page. */
const moveFocus = (from: HTMLElement, isBackward: boolean): void => {
  const stops = listTabStops(document.body, from);
  const at = stops.indexOf(from);
  const next = isBackward ? stops.slice(0, at).at(-1) : stops.at(at + 1);
  if (next instanceof HTMLElement) next.focus();
  else from.blur();
};

/** What a browser does with a key pressed in an input. */
const actOnInput = (
  { key, modified = false }: PressedKey,
  input: HTMLInputElement,
  editor: FieldEditor,
  flush: Flush,
): void => {
  const isToggle = input.matches(TOGGLES);
  const step = input.type === "radio" ? RADIO_STEPS[key] : undefined;
  if (step !== undefined) {
    moveRadio(input, step, flush);
  } else if (key === "Enter") {
    editor.commit(input);
    const { form } = input;
    if (form !== null) flush(() => submitByEnter(form));
  } else if (!isToggle && !input.readOnly && key.length === 1 && !modified) {
    editor.edit(input, `${input.value}${key}`);
  }
};

/** What a browser does with a key going down that no handler kept. */
const actOnKey = (
  pressed: PressedKey,
  target: HTMLElement,
  editor: FieldEditor,
  flush: Flush,
): void => {
  const { key, shift = false, modified = false } = pressed;
  if (key === "Tab") {
    flush(() => moveFocus(target, shift));
  } else if (target instanceof HTMLInputElement) {
    actOnInput(pressed, target, editor, flush);
  } else if (key === "Enter" && target.matches(PRESSED_BY_ENTER)) {
    flush(() =>
      fireEvent.click(target, { shiftKey: shift, ctrlKey: modified }),
    );
  }
};

/**
 * Press a key where the focus is, and do what a browser does with it where
 * no handler kept it: a character is typed where the focus then is. Space
 * presses as it comes up, where it went down.
 *
 * @throws Where the key would leave the page.
 * @note Impure: dispatches the key and moves the focus.
 */
export default function pressKeyOn(
  pressed: PressedKey,
  editor: FieldEditor,
  flush: Flush,
): void {
  const {
    key,
    shift = false,
    modified = false,
    composing = false,
    direction = "",
  } = pressed;
  const init = {
    key,
    shiftKey: shift,
    ctrlKey: modified,
    // Safari's mark on the key that ends a composition: 229 alone.
    ...(composing ? { keyCode: 229 } : {}),
  };
  const first = findFocused();
  let isKept = false;
  const { documentElement } = document;
  const { dir } = documentElement;
  documentElement.dir = direction;
  flush(() => {
    isKept = !fireEvent.keyDown(first, init);
  });
  documentElement.dir = dir;
  const target = findFocused();
  if (!isKept && !composing) {
    keepPage(target, () => actOnKey(pressed, target, editor, flush));
  }
  // The key comes up wherever its press put the focus.
  const last = findFocused();
  let isUpKept = false;
  flush(() => {
    isUpKept = !fireEvent.keyUp(last, init);
  });
  if (
    key === " " &&
    !isKept &&
    !isUpKept &&
    !composing &&
    last === first &&
    first.matches(PRESSED_BY_SPACE)
  ) {
    keepPage(first, () =>
      flush(() =>
        fireEvent.click(first, { shiftKey: shift, ctrlKey: modified }),
      ),
    );
  }
}
