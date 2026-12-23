import { fireEvent } from "@testing-library/dom";
import type { FieldEditor, Flush } from "./types.js";

/**
 * Give a field new text in place of its own, as a reader who selects it all
 * and types; in a `select`, choose the option the text names, which reports
 * `input` and `change` at once.
 *
 * @throws Over an element that takes no text, or none now, or a choice it
 * does not offer.
 * @note Impure: focuses the field and changes it.
 */
export default function typeInto(
  field: HTMLElement,
  text: string,
  editor: FieldEditor,
  flush: Flush,
): void {
  if (field.matches(":disabled, input[readonly]")) {
    throw new Error(`the ${field.localName} takes no text now`);
  }
  flush(() => field.focus());
  if (field instanceof HTMLInputElement) {
    editor.edit(field, text);
    return;
  }
  if (!(field instanceof HTMLSelectElement)) {
    throw new Error(`no text to type into a ${field.localName}`);
  }
  const option = Array.from(field.options).find((one) => one.text === text);
  if (option === undefined || option.disabled) {
    throw new Error(`no option "${text}" to choose`);
  }
  flush(() => fireEvent.input(field, { target: { value: option.value } }));
  flush(() => fireEvent.change(field));
}
