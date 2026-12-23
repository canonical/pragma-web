import type { ContextualMenuEntry } from "../types.js";

/** Whether the entries hold an action at any depth, disabled ones included. */
export function hasAction(entries: readonly ContextualMenuEntry[]): boolean {
  return entries.some(
    (entry) =>
      entry.type === "action" ||
      (entry.type === "submenu" && hasAction(entry.items)),
  );
}
