import { useEffect } from "react";
import type {
  UseCollapseShortcutProps,
  UseCollapseShortcutResult,
} from "./types.js";

/**
 * The rail-collapse shortcut: Ctrl+B. A single module-level constant so
 * the key can change in one place if a consumer needs a different
 * binding.
 */
const COLLAPSE_SHORTCUT = { key: "b", ctrlKey: true } as const;

/**
 * Binds `COLLAPSE_SHORTCUT` to `onTrigger` while `condition` holds.
 * `SideNavigation` calls this with its `keyboardShortcut` prop
 * (default `true`).
 *
 * The match is exact: the Ctrl+B chord with no other modifiers held, and
 * only when the event's target is not an editable element (an input,
 * textarea, select, or contenteditable host) — Ctrl+B is bold in editors,
 * and the shortcut must never steal it.
 */
const useCollapseShortcut = ({
  condition = false,
  owner,
  onTrigger,
}: UseCollapseShortcutProps): UseCollapseShortcutResult => {
  useEffect(() => {
    if (!condition) return;
    const view = owner?.current?.ownerDocument.defaultView ?? window;

    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (
        !target ||
        !("closest" in target) ||
        typeof target.closest !== "function"
      ) {
        return false;
      }
      // Selector-based (not `target.isContentEditable`) so jsdom, which does
      // not implement that property, resolves the same answer in tests.
      return (
        target.closest(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
        ) !== null
      );
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (
        event.ctrlKey === COLLAPSE_SHORTCUT.ctrlKey &&
        !event.shiftKey &&
        !event.altKey &&
        !event.metaKey &&
        event.key.toLowerCase() === COLLAPSE_SHORTCUT.key &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        onTrigger();
      }
    };

    view.addEventListener("keydown", handleKeyDown);
    return () => view.removeEventListener("keydown", handleKeyDown);
  }, [condition, onTrigger, owner]);
};

export default useCollapseShortcut;
