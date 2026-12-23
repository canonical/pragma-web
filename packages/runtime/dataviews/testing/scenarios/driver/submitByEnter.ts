import { fireEvent } from "@testing-library/dom";

/** The inputs that do not count as a form's fields here. */
const TOGGLES = "[type=checkbox], [type=radio], [type=hidden]";

/**
 * Submit a form as Enter in one of its fields does: by its first submit
 * button, not at all where that one is disabled, and without one only where
 * the form has a single field.
 *
 * @note Impure: clicks the button, or submits the form.
 */
export default function submitByEnter(form: HTMLFormElement): void {
  const controls = Array.from(form.elements);
  const button = controls.find(
    (control) =>
      (control instanceof HTMLButtonElement ||
        control instanceof HTMLInputElement) &&
      control.type === "submit",
  );
  if (button !== undefined) {
    if (!button.matches(":disabled")) fireEvent.click(button);
    return;
  }
  const fields = controls.filter(
    (control) =>
      control instanceof HTMLInputElement && !control.matches(TOGGLES),
  );
  if (fields.length <= 1) form.requestSubmit();
}
