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

const spell = (nodes: readonly Node[]): readonly string[] => {
  const lines: string[] = [];
  let text = "";
  const endText = (): void => {
    const words = text.replaceAll(/\s+/g, " ").trim();
    if (words !== "") {
      lines.push(JSON.stringify(words));
    }
    text = "";
  };
  for (const node of nodes) {
    if (!isElement(node)) {
      // A comment is a mark hydration reads.
      text += node.nodeType === 3 ? node.textContent : "";
      continue;
    }
    endText();
    const attributes = [...node.attributes]
      .filter(({ name }) => !OWN.has(name))
      .map(spellAttribute)
      .sort();
    lines.push(
      `<${node.localName}${attributes.join("")}>`,
      ...spell([...node.childNodes]).map((line) => `  ${line}`),
    );
  }
  endText();
  return lines;
};

/**
 * Spell a server's markup one node a line, so that two frameworks' can be
 * compared: text cut in pieces is whole, and what one framework writes for
 * itself is left out: comments, ids, and the names of controls. Reads the
 * markup in a document of its own, so it needs a DOM. Pure.
 *
 * @param markup - What the server sent.
 * @returns The spelling.
 */
export default function spellMarkup(markup: string): string {
  const { body } = new DOMParser().parseFromString(markup, "text/html");
  return spell([...body.childNodes]).join("\n");
}
