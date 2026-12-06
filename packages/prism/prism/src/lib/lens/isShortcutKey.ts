function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/**
 * Whether a key press may act as a single-key shortcut: no modifier, not
 * part of a composition or a held key, and not typed into a field, where the
 * key belongs to the text.
 */
export default function isShortcutKey(event: KeyboardEvent): boolean {
  return !(
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.isComposing ||
    event.repeat ||
    isEditable(event.target)
  );
}
