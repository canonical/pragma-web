import type { EntryCombobox } from "./types.js";

/** The ids and the anchor of one field's suggestions, from its prefix. */
export const spellListIds = (
  prefix: string,
): {
  readonly listbox: string;
  readonly footer: string;
  readonly description: string;
  readonly anchor: string;
  /** Percent-encoded, since an id reference holds no whitespace. */
  readonly option: (id: string) => string;
} => ({
  listbox: `${prefix}-listbox`,
  footer: `${prefix}-footer`,
  description: `${prefix}-description`,
  anchor: `--query-input-${prefix.replace(/[^\w-]/g, "")}`,
  option: (id) => `${prefix}-option-${encodeURIComponent(id)}`,
});

/**
 * Spell an entry as the combobox of a field's suggestions: the entry that
 * holds the tab stop controls the list while it shows, and any other reads
 * as collapsed.
 *
 * @param props - The field's prefix, whether its list shows, whether this
 * entry holds the stop, the option highlighted, whether the list has a
 * footer, and what a press in the text does.
 * @returns The entry's attributes, as a chip's entry and the field's own take them.
 */
export default function spellCombobox({
  prefix,
  isOpen,
  holdsStop,
  highlighted,
  hasFooter,
  onHighlight,
}: {
  readonly prefix: string;
  readonly isOpen: boolean;
  readonly holdsStop: boolean;
  readonly highlighted: string | undefined;
  readonly hasFooter: boolean;
  readonly onHighlight: ((id: string | undefined) => void) | undefined;
}): EntryCombobox {
  const ids = spellListIds(prefix);
  const controls = isOpen && holdsStop;
  return {
    expanded: controls,
    controls: controls ? ids.listbox : undefined,
    activeDescendant:
      controls && highlighted !== undefined
        ? ids.option(highlighted)
        : undefined,
    describedBy: controls && hasFooter ? ids.footer : undefined,
    anchorName: controls ? ids.anchor : undefined,
    // A press in the text highlights nothing, so Tab takes what is typed.
    onClick: () => {
      if (controls) onHighlight?.(undefined);
    },
  };
}
