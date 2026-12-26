/** The attributes that only say an element waits for scripts. */
const SCRIPT_MARKS = ["defer-hydration"];

/** The inputs whose `value` is no text of the reader's: it is what they submit. */
const FIXED_VALUES = ["hidden", "checkbox", "radio", "submit", "button"];

/**
 * Whether an attribute only starts what the element then holds itself: a
 * box's check, an option's choice, the text of a field, and a disclosure or a
 * dialog a reader may have opened before scripts ran.
 */
const isHeldByProperty = (element: Element, name: string): boolean =>
  ((element instanceof HTMLDetailsElement ||
    element instanceof HTMLDialogElement) &&
    name === "open") ||
  (element instanceof HTMLInputElement &&
    (name === "checked" ||
      (name === "value" && !FIXED_VALUES.includes(element.type)))) ||
  (element instanceof HTMLOptionElement && name === "selected");

/** What a native control shows, which a property holds after a drawing. */
const readShownState = (element: Element): string => {
  if (
    element instanceof HTMLInputElement &&
    (element.type === "checkbox" || element.type === "radio")
  ) {
    return `${element.checked ? " :checked" : ""}${element.indeterminate ? " :indeterminate" : ""}`;
  }
  if (element instanceof HTMLOptionElement) {
    return element.selected ? " :selected" : "";
  }
  return "";
};

/** The attributes of one element, sorted, less what a property holds. */
const readAttributes = (element: Element): string =>
  [...element.attributes]
    .filter(
      ({ name }) =>
        !SCRIPT_MARKS.includes(name) && !isHeldByProperty(element, name),
    )
    .map(({ name, value }) => ` ${name}="${value}"`)
    .sort()
    .join("");

/**
 * Spell what a tree draws: each element with its attributes and what its
 * native control shows, and each text, in order, through every shadow root.
 * Comments and stylesheets are left out, so a server's markup and a browser's
 * drawing of the same page spell the same.
 *
 * @param root - The tree: a container, or a shadow root.
 * @param isSpelledApart - Says of which elements only the light tree is
 * spelled: one whose shadow root is spelled by itself. None by default.
 * @returns The spelling, one node a line.
 */
export default function readMarkup(
  root: ParentNode,
  isSpelledApart: (element: Element) => boolean = () => false,
): string {
  return [...root.childNodes]
    .flatMap((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent === ""
          ? []
          : [JSON.stringify(node.textContent)];
      }
      if (!(node instanceof Element) || node.localName === "style") {
        return [];
      }
      const inner = readMarkup(
        isSpelledApart(node) ? node : (node.shadowRoot ?? node),
        isSpelledApart,
      );
      return [
        `<${node.localName}${readAttributes(node)}${readShownState(node)}>`,
        ...(inner === "" ? [] : inner.split("\n").map((line) => `  ${line}`)),
      ];
    })
    .join("\n");
}
