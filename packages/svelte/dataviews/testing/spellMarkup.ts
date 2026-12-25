/** What only names one element to another: each framework makes its own. */
const REFERENCES = new Set([
  "for",
  "form",
  "commandfor",
  "popovertarget",
  "aria-labelledby",
  "aria-describedby",
  "aria-controls",
]);

/**
 * What stands in the markup of one framework alone: an element's own id, and
 * the name a control is given its focus back by.
 */
const OWN = new Set(["id", "data-control"]);

const spellAttribute = ({ name, value }: Attr): string => {
  if (REFERENCES.has(name)) {
    return ` ${name}`;
  }
  switch (name) {
    case "class":
      return ` class="${value.trim().split(/\s+/).sort().join(" ")}"`;
    case "style":
      return ` style="${value.replaceAll(/\s*([:;])\s*/g, "$1").replace(/;$/, "")}"`;
    case "checked":
    case "selected":
      return ` ${name}`;
    default:
      return ` ${name}="${value}"`;
  }
};

const isElement = (node: Node): node is Element => node.nodeType === 1;

/** The elements drawn within a line of text, where a space beside one shows. */
const INLINE = new Set([
  "a",
  "button",
  "input",
  "label",
  "select",
  "span",
  "svg",
]);

const isInline = (element: Element | null): boolean =>
  element !== null && INLINE.has(element.localName);

const spell = (nodes: readonly Node[]): readonly string[] => {
  const lines: string[] = [];
  let text = "";
  let before: Element | null = null;
  const endText = (after: Element | null): void => {
    const spaced = text.replaceAll(/\s+/g, " ");
    text = "";
    const words = spaced.trim();
    if (words !== "") {
      lines.push(
        JSON.stringify(
          `${before !== null && spaced.startsWith(" ") ? " " : ""}${words}${after !== null && spaced.endsWith(" ") ? " " : ""}`,
        ),
      );
    } else if (spaced !== "" && isInline(before) && isInline(after)) {
      lines.push('" "');
    }
  };
  for (const node of nodes) {
    if (!isElement(node)) {
      // A comment is a mark hydration reads.
      text += node.nodeType === 3 ? node.textContent : "";
      continue;
    }
    endText(node);
    before = node;
    const attributes = [...node.attributes]
      .filter(({ name }) => !OWN.has(name))
      .map(spellAttribute)
      .sort();
    lines.push(
      `<${node.localName}${attributes.join("")}>`,
      ...spell([...node.childNodes]).map((line) => `  ${line}`),
    );
  }
  endText(null);
  return lines;
};

/**
 * Spell a server's markup one node a line, so that two frameworks' can be
 * compared: text cut in pieces is whole, and what one framework writes for
 * itself is left out: comments, ids, and the names of controls. White space is
 * one space, held where a line of text shows it: beside words, and between two
 * inline elements. At an element's edge, and beside an element that takes a
 * line of its own, it draws nothing and is left out. Reads the markup in a
 * document of its own, so it needs a DOM. Pure.
 *
 * @param markup - What the server sent.
 * @returns The spelling.
 */
export default function spellMarkup(markup: string): string {
  const { body } = new DOMParser().parseFromString(markup, "text/html");
  return spell([...body.childNodes]).join("\n");
}
