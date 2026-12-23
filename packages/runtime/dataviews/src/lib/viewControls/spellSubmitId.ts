import type { ViewDialogId } from "./types.js";

/**
 * Spell the id of the button that answers a dialog, unlike that of the button
 * that opens it.
 *
 * @param id - The dialog.
 * @returns The id, for `data-control`.
 */
export default function spellSubmitId(id: ViewDialogId): string {
  return `submit-${id}`;
}
