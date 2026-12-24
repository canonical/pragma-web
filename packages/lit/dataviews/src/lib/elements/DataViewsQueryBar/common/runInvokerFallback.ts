/**
 * Run an invoker button's command on its dialog where the browser does not:
 * show it modally, or close it. Where the browser runs the command itself,
 * this does nothing, so the dialog never sees it twice.
 *
 * @param event - The click on a button carrying `commandfor` and `command`.
 * @note Impure: shows or closes the dialog the button names, in its own tree.
 */
export default function runInvokerFallback(event: Event): void {
  // Read off the prototype, as a browser without invoker commands lacks it.
  if ("command" in HTMLButtonElement.prototype) return;
  const button = event.currentTarget as HTMLButtonElement;
  const target = (button.getRootNode() as Document | ShadowRoot).getElementById(
    button.getAttribute("commandfor") ?? "",
  );
  if (!(target instanceof HTMLDialogElement)) return;
  const command = button.getAttribute("command");
  if (command === "show-modal" && !target.open) target.showModal();
  if (command === "close" && target.open) target.close();
}
