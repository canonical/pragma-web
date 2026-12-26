/** What Tab reaches inside a panel, in document order. */
const TABBABLE = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]",
]
  .map((selector) => `${selector}:not([tabindex="-1"])`)
  .join(", ");

/**
 * Move focus to the first control in a panel that takes it, skipping those
 * inside a hidden or inert subtree and those the browser refuses. With none,
 * the panel takes focus.
 *
 * @note Impure: moves the document's focus.
 *
 * @param panel - What holds the controls, and can take the focus itself.
 */
export default function focusFirstControl(panel: HTMLElement): void {
  const root = panel.getRootNode() as Document | ShadowRoot;
  for (const control of panel.querySelectorAll<HTMLElement>(TABBABLE)) {
    if (control.closest("[hidden], [inert]") !== null) continue;
    control.focus();
    if (root.activeElement === control) return;
  }
  panel.focus();
}
