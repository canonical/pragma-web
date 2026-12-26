import settlePage from "./settlePage.js";

/** Who can reset a form. */
export const RESETS = ["a press", "a script"] as const;

/** Every control back to what its markup says, as a browser's reset has it. */
const emptyControls = (form: HTMLFormElement): void => {
  for (const control of form.elements) {
    if (control instanceof HTMLInputElement) {
      control.value = control.defaultValue;
      control.checked = control.defaultChecked;
    } else if (control instanceof HTMLSelectElement) {
      for (const option of control.options) {
        option.selected = option.defaultSelected;
      }
    }
  }
};

/**
 * Reset a form, and let what follows its reset run. A script's reset empties
 * the controls before anything its event queued runs. A reader's press on a
 * reset button empties them only after, which this stands in for: jsdom has
 * the first order alone. A reset the application prevents empties nothing.
 *
 * @param form - The form, in the document or in a shadow root.
 * @param by - Who resets it.
 * @returns Once the page is drawn again, in a task after the event's.
 * @note Impure: resets the form.
 */
export default async function resetForm(
  form: HTMLFormElement,
  by: (typeof RESETS)[number],
): Promise<void> {
  if (by === "a script") {
    form.reset();
  } else if (
    form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))
  ) {
    await Promise.resolve();
    emptyControls(form);
  }
  // Tasks run in turn: what the event left for a later one has run by then.
  await settlePage(form.ownerDocument);
}
