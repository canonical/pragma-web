/**
 * Calls `onReset` once a reset of the control's form has restored the
 * controls' default values, as Svelte's value bindings read them: a tick after
 * the `reset` event, and only when no listener cancelled the reset. Returns
 * the function that stops listening, so it can end an attachment.
 * @note Impure: listens to the control's form.
 */
export default function listenToFormReset(
  control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  onReset: () => void,
): () => void {
  const form = control.form;
  if (!form) return () => {};
  const handleReset = (event: Event) => {
    queueMicrotask(() => {
      if (!event.defaultPrevented) onReset();
    });
  };
  form.addEventListener("reset", handleReset);
  return () => form.removeEventListener("reset", handleReset);
}
