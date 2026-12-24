/** The generated ids of Svelte: `s1` from a server, `c1` in a browser. */
const GENERATED_ID = /\b[sc]\d+\b/g;

/** The attributes whose state a browser keeps as a property. */
const STATEFUL = new Set(["value", "checked", "selected"]);

/** One element's style, declaration by declaration, however it was written. */
const readStyle = (element: HTMLElement | SVGElement): string =>
  Array.from(
    element.style,
    (name) => `${name}:${element.style.getPropertyValue(name).trim()}`,
  )
    .sort()
    .join(";");

/** What a form control holds, read where a browser keeps it. */
const readHeld = (element: Element): string => {
  if (element instanceof HTMLInputElement) {
    return ` value=${JSON.stringify(element.value)} checked=${element.checked}`;
  }
  if (element instanceof HTMLOptionElement) {
    return ` value=${JSON.stringify(element.value)} selected=${element.selected}`;
  }
  return "";
};

/** One node and all inside it, as text that reads the same however drawn. */
const readNode = (node: Node): string => {
  if (node instanceof Text) return node.data;
  if (!(node instanceof Element)) return "";
  const attributes = Array.from(node.attributes)
    .filter(({ name }) => !STATEFUL.has(name))
    .map(({ name, value }) =>
      name === "style" &&
      (node instanceof HTMLElement || node instanceof SVGElement)
        ? `style=${JSON.stringify(readStyle(node))}`
        : `${name}=${JSON.stringify(value.trim().replace(/\s+/g, " "))}`,
    )
    .sort()
    .join(" ");
  // What stands in a `noscript` is for a page whose scripts never run: a
  // browser that runs them draws none of it.
  const inside =
    node.localName === "noscript"
      ? ""
      : Array.from(node.childNodes, readNode).join("");
  return `<${node.localName} ${attributes}${readHeld(node)}>${inside}</${node.localName}>`;
};

/**
 * Read what a page draws as text that is the same for a server's markup, for
 * what hydration made of it and for a fresh drawing in a browser, wherever
 * the three show the same page: without the comments only Svelte reads,
 * without what a `noscript` holds,
 * whatever the order of the attributes, with what a control holds read from
 * the control, and with generated ids numbered in their order of appearance.
 *
 * @param root - The element that holds the page.
 * @returns The page, as text to compare.
 */
export default function readDrawing(root: ParentNode): string {
  const seen = new Map<string, string>();
  return Array.from(root.childNodes, readNode)
    .join("")
    .replace(GENERATED_ID, (id) => {
      const known = seen.get(id) ?? `id-${seen.size + 1}`;
      seen.set(id, known);
      return known;
    });
}
