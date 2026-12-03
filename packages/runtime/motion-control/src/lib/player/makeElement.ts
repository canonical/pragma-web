/**
 * Makes an element.
 *
 * @param tag - Its tag name.
 * @param className - Its classes, if any.
 * @param html - Its content, if any.
 * @returns The element, not yet in the page.
 */
export default function makeElement(
  tag: string,
  className = "",
  html = "",
): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.innerHTML = html;
  return element;
}
