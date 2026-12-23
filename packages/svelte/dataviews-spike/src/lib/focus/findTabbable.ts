const TABBABLE =
  "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])";

/** Whether Tab reaches an element, but for its layout. */
const isTabbable = (element: HTMLElement): boolean =>
  element.tabIndex >= 0 &&
  !element.matches(":disabled, [type=hidden]") &&
  element.closest("[popover]:not(:popover-open), [hidden]") === null;

/** What Tab reaches inside an element, in order. */
export const listTabbable = (root: ParentNode): readonly HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(isTabbable);

/** What Tab or Shift+Tab reaches after leaving a part's toolbar. */
export const findTabbableBeyond = (
  part: HTMLElement,
  direction: "forward" | "backward",
): HTMLElement | undefined => {
  const toolbar = part.querySelector('[role="toolbar"]') ?? part;
  const isAfter = (element: Element): boolean =>
    Boolean(
      toolbar.compareDocumentPosition(element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    );
  const outside = listTabbable(document).filter(
    (element) => !toolbar.contains(element) && element.checkVisibility(),
  );
  return direction === "forward"
    ? outside.find(isAfter)
    : outside.findLast((element) => !isAfter(element));
};
