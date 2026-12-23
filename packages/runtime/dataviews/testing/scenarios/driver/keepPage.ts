/** The nearest link or form an event came from, one's own included. */
const findExit = (event: Event): Element | undefined =>
  event
    .composedPath()
    .filter((at) => at instanceof Element)
    .find((at) => at.matches(event.type === "submit" ? "form" : "a[href]"));

/** Whether a press on a link opens it beside the page, by a key held. */
const isElsewhere = (event: Event): boolean =>
  event instanceof MouseEvent &&
  (event.ctrlKey || event.metaKey || event.shiftKey);

/**
 * Do something to an element, and fail where a browser would then leave the
 * page: by a link or a form whose event no handler kept. A press with a key
 * held opens a link beside the page, so it fails where a handler keeps that
 * one.
 *
 * @throws With where the page would go, or what was kept from opening.
 * @note Impure: listens to the page while it acts.
 */
export default function keepPage(element: Element, act: () => void): void {
  const seen: { readonly event: Event; readonly exit: Element }[] = [];
  // Heard first, and judged once every handler has had it: one that only
  // stops an event keeps nothing.
  const watch = (event: Event): void => {
    const exit = findExit(event);
    if (exit !== undefined) seen.push({ event, exit });
  };
  // A submission does not cross out of a shadow root, as a click does.
  const root = element.getRootNode();
  window.addEventListener("click", watch, true);
  root.addEventListener("submit", watch, true);
  try {
    act();
  } finally {
    window.removeEventListener("click", watch, true);
    root.removeEventListener("submit", watch, true);
  }
  for (const { event, exit } of seen) {
    if (event.defaultPrevented !== isElsewhere(event)) continue;
    const address =
      exit.getAttribute("href") ?? exit.getAttribute("action") ?? "";
    throw new Error(
      event.defaultPrevented
        ? `"${address}" was kept from opening beside the page`
        : `the page was left for "${address}"`,
    );
  }
}
