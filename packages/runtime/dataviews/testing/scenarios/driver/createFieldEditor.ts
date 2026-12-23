import { fireEvent } from "@testing-library/dom";
import type { FieldEditor, Flush } from "./types.js";

/**
 * Create what types into a page's text fields as a browser reports it: each
 * edit is an `input` at once, and all of them one `change` when the text is
 * committed or the focus leaves the field, unless it is back to what it was.
 *
 * @note Impure: remembers the fields whose `change` is still to come,
 * changes them and dispatches their events.
 */
export default function createFieldEditor(flush: Flush): FieldEditor {
  const uncommitted = new WeakMap<HTMLInputElement, string>();
  const commit = (field: HTMLInputElement): void => {
    const before = uncommitted.get(field);
    uncommitted.delete(field);
    if (before === undefined || before === field.value) return;
    flush(() => fireEvent.change(field));
  };
  return {
    commit,
    edit: (field, value) => {
      if (!uncommitted.has(field)) {
        uncommitted.set(field, field.value);
        // Captured, as a browser reports the change before it takes the
        // focus.
        field.addEventListener("blur", () => commit(field), {
          capture: true,
          once: true,
        });
      }
      flush(() => fireEvent.input(field, { target: { value } }));
    },
  };
}
