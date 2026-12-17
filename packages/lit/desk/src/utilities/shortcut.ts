export function searchShortcut(
  event: KeyboardEvent,
  host: HTMLElement,
  focus: () => void,
) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    host.hidden
  )
    return;
  const target = event.composedPath()[0];
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches("input,textarea,select"))
  )
    return;
  if (
    (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) ||
    (event.key === "/" && !event.metaKey && !event.ctrlKey)
  ) {
    event.preventDefault();
    focus();
  }
}
