/**
 * Writes an element as markup that can be drawn outside its page and still match the page's style rules.
 *
 * The element is copied whole. Each of its ancestors is copied empty and wrapped round it, so that a rule
 * written against an ancestor still matches; an ancestor's copy takes no room of its own, so the element
 * stands at the top left. What a reader typed into a field is written into the copy, since a field's markup
 * does not carry it.
 *
 * @param element - The element to write.
 * @param omit - A selector for parts to leave out of the copy.
 * @returns The markup, well formed as XML.
 */
export default function serializeElement(
  element: HTMLElement,
  omit?: string,
): string {
  const copy = element.cloneNode(true) as HTMLElement;
  const typed = Array.from(
    element.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input, textarea",
    ),
  );
  Array.from(copy.querySelectorAll("input, textarea")).forEach(
    (field, index) => {
      // The copy holds the same fields in the same order as the element it was made from.
      const { value } = typed[index] as HTMLInputElement;
      if (field.tagName === "TEXTAREA") field.textContent = value;
      else field.setAttribute("value", value);
    },
  );
  if (omit)
    for (const part of Array.from(copy.querySelectorAll(omit))) part.remove();
  let top: HTMLElement = copy;
  for (
    let ancestor = element.parentElement;
    ancestor !== null && ancestor !== element.ownerDocument.documentElement;
    ancestor = ancestor.parentElement
  ) {
    const shell = ancestor.cloneNode(false) as HTMLElement;
    shell.setAttribute("style", "display: contents");
    shell.appendChild(top);
    top = shell;
  }
  return new XMLSerializer().serializeToString(top);
}
