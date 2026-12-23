import findFocusHolder from "./findFocusHolder.js";
import isHeldBy from "./isHeldBy.js";

/** The open modals, in the order they opened, each with what had the focus. */
const openers = new Map<HTMLDialogElement, Element | null>();

const FOCUSABLE =
  "input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], summary, [tabindex]";

/** Run the invoker command of a clicked button, as the platform does. */
const handleCommandClick = (event: MouseEvent): void => {
  const invoker = event
    .composedPath()
    .find(
      (node): node is HTMLButtonElement =>
        node instanceof HTMLButtonElement && node.hasAttribute("commandfor"),
    );
  if (event.defaultPrevented || invoker === undefined || invoker.disabled) {
    return;
  }
  // The target is in the invoker's own tree: a document or a shadow root.
  const root = invoker.getRootNode();
  const target = (root instanceof ShadowRoot ? root : document).getElementById(
    String(invoker.getAttribute("commandfor")),
  );
  if (!(target instanceof HTMLDialogElement)) {
    return;
  }
  const command = invoker.getAttribute("command");
  if (command === "show-modal" && !target.open) {
    // A click focuses its button first, as Chromium and Gecko do.
    invoker.focus();
    target.showModal();
  } else if (command === "close") {
    target.close();
  }
};

/** Cancel the topmost open dialog on Escape, as the platform does. */
const handleEscapeKeyDown = (event: KeyboardEvent): void => {
  if (event.key !== "Escape" || event.defaultPrevented) {
    return;
  }
  const top = [...openers.keys()]
    .filter((dialog) => dialog.isConnected && dialog.open)
    .at(-1);
  if (top === undefined) {
    return;
  }
  event.preventDefault();
  if (top.dispatchEvent(new Event("cancel", { cancelable: true }))) {
    top.close();
  }
};

/**
 * Stand in for what jsdom's `<dialog>` lacks, as the platform behaves:
 * `showModal` focuses the `autofocus` element or the first control, `close`
 * returns the focus to the opener, a button's `commandfor` and `command`
 * open or close the dialog it names, and Escape cancels the modal opened last.
 * A dialog in a shadow root behaves the same. The page behind a modal stays
 * reachable: that it is inert is a browser test's. Does nothing without a
 * DOM, or where dialogs are native.
 *
 * @note Impure: patches `HTMLDialogElement.prototype` and listens on the
 * document.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function standInDialogs(): void {
  if (
    typeof HTMLDialogElement === "undefined" ||
    typeof HTMLDialogElement.prototype.showModal === "function"
  ) {
    return;
  }
  HTMLDialogElement.prototype.showModal = function showModal(
    this: HTMLDialogElement,
  ): void {
    if (this.open) {
      throw new DOMException(
        "The dialog is already open.",
        "InvalidStateError",
      );
    }
    // A dialog left open as its page went is no longer on top of anything.
    openers.delete(this);
    openers.set(this, findFocusHolder());
    this.open = true;
    (
      this.querySelector<HTMLElement>("[autofocus]") ??
      this.querySelector<HTMLElement>(FOCUSABLE)
    )?.focus();
  };
  HTMLDialogElement.prototype.close = function close(
    this: HTMLDialogElement,
  ): void {
    if (!this.open) {
      return;
    }
    this.open = false;
    const opener = openers.get(this);
    openers.delete(this);
    if (opener instanceof HTMLElement && opener.isConnected) {
      opener.focus();
    }
    // A focus the opener could not take leaves the closed dialog for the
    // body, as it does in a browser.
    const holder = findFocusHolder();
    if (holder instanceof HTMLElement && isHeldBy(holder, this)) {
      holder.blur();
    }
    this.dispatchEvent(new Event("close"));
  };
  document.addEventListener("click", handleCommandClick);
  document.addEventListener("keydown", handleEscapeKeyDown);
}
