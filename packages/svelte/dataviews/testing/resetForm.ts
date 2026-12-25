import { flushSync, tick } from "svelte";

const stopHere = (event: Event): void => event.stopImmediatePropagation();

/**
 * Reset a form, and let each of its controls hear of it. A script's reset
 * empties the controls before what its event calls for runs; a reader's press
 * on a reset button empties them only after, which this stands in for. A
 * reset the application prevents empties nothing.
 *
 * @param form - The form that owns the controls.
 * @param by - Who resets it.
 * @returns Once the page is drawn again, in a task after the event's.
 * @note Impure: resets the form.
 */
export default async function resetForm(
  form: HTMLFormElement,
  by: "a press" | "a script",
): Promise<void> {
  if (by === "a script") form.reset();
  else if (
    form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }))
  ) {
    await tick();
    // The controls change now, and the document hears of it no more. A shadow
    // root does: its window never hears of a reset.
    window.addEventListener("reset", stopHere, { capture: true });
    form.reset();
    window.removeEventListener("reset", stopHere, { capture: true });
  }
  // Tasks run in turn: what the event left for a later one has run by then.
  await new Promise((resolve) => setTimeout(resolve));
  flushSync();
}
