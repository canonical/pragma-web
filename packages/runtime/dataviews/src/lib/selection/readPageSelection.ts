import type { PageSelection, SelectionReader } from "./types.js";

/**
 * The selection over the records of a page: checked when every one is
 * selected, never over an empty page, and mixed when some are. Toggling
 * adds or removes exactly those records, and leaves a selection made
 * elsewhere in the collection alone.
 *
 * @note Impure: reads the selection as it stands. Read it again when the
 * selection or the page moves.
 *
 * @param selection - The selection.
 * @param ids - The records of the page.
 * @returns How much of the page is selected, and what toggles it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readPageSelection(
  selection: SelectionReader,
  ids: readonly string[],
): PageSelection {
  const { ids: selected } = selection.state.get();
  // Counted, not filtered: every redraw of the control runs this.
  let count = 0;
  for (const id of ids) {
    if (selected.has(id)) count += 1;
  }
  const checked = ids.length > 0 && count === ids.length;
  return {
    checked,
    mixed: count > 0 && !checked,
    toggle: () => {
      if (checked) {
        selection.remove(ids);
      } else {
        selection.add(ids);
      }
    },
  };
}
