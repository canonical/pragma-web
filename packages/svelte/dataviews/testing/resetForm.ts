import { flushSync, tick } from "svelte";

/**
 * Reset a form, and let each of its controls hear of it. A script's reset
 * empties the controls before what its event calls for runs; a reader's press
 * on a reset button empties them only after, which this stands in for.
 *
 * @param form - The form that owns the controls.
 * @param by - Who resets it.
 * @returns Once the page is drawn again.
 * @note Impure: resets the form.
 */
export default async function resetForm(
  form: HTMLFormElement,
  by: "a press" | "a script",
): Promise<void> {
  if (by === "a press") {
    form.dispatchEvent(new Event("reset", { bubbles: true }));
    await tick();
    // The controls change now, and nothing hears of it again.
    window.addEventListener(
      "reset",
      (event) => event.stopImmediatePropagation(),
      { capture: true, once: true },
    );
  }
  form.reset();
  await tick();
  flushSync();
}
