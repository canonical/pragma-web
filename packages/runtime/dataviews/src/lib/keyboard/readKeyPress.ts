import type { KeyPress } from "./types.js";

/** The members of a keyboard event a key press is read from. */
type KeyEvent = {
  readonly key: string;
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly isComposing: boolean;
  readonly keyCode: number;
};

/** The members of a text field its caret is read from. */
type CaretField = {
  readonly value: string;
  readonly selectionStart: number | null;
  readonly selectionEnd: number | null;
};

/** Where the caret is in a field's text. */
const readCaret = (field: CaretField | null): KeyPress["caret"] => {
  if (field === null) return null;
  // A field with no selection, such as a native date, keeps its arrows.
  if (field.selectionStart === null || field.selectionEnd === null) {
    return "inside";
  }
  const isAtStart = field.selectionStart === 0;
  const isAtEnd = field.selectionEnd === field.value.length;
  if (isAtStart) return isAtEnd ? "both" : "start";
  return isAtEnd ? "end" : "inside";
};

/**
 * Read a key press from its platform event: the key, whether a command key
 * was held, and where the caret stands. The text's direction is the
 * binding's to add. Pure.
 *
 * @param event - The keyboard event.
 * @param field - The text field it was pressed in, or null on a control
 * without text.
 * @returns The key press, as a machine's `press` takes it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readKeyPress(
  event: KeyEvent,
  field: CaretField | null,
): KeyPress {
  return {
    key: event.key,
    shift: event.shiftKey,
    modified: event.ctrlKey || event.metaKey || event.altKey,
    // Safari ends a composition before the Enter that confirms it, and marks
    // that key 229.
    composing: event.isComposing || event.keyCode === 229,
    caret: readCaret(field),
  };
}
