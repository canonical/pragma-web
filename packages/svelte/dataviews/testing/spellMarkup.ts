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

/** The elements whose content flows in the line of text around them. */
const FLOWING = new Set([
  "a",
  "abbr",
  "b",
  "bdi",
  "bdo",
  "cite",
  "code",
  "data",
  "del",
  "dfn",
  "em",
  "i",
  "ins",
  "kbd",
  "label",
  "mark",
  "output",
  "q",
  "s",
  "samp",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "time",
  "u",
  "var",
]);

/** The elements that stand in the line as a box, which trims its own edges. */
const BOXED = new Set([
  "button",
  "img",
  "input",
  "meter",
  "progress",
  "select",
  "svg",
  "textarea",
]);

/**
 * Whether a space shows against what it stands beside: an element in the
 * line, or, where there is none, the inner edge of its parent.
 */
const showsSpace = (beside: Element | null, parent: Element): boolean =>
  beside === null
    ? FLOWING.has(parent.localName)
    : FLOWING.has(beside.localName) || BOXED.has(beside.localName);

const spell = (parent: Element): readonly string[] => {
  const lines: string[] = [];
  let text = "";
  let before: Element | null = null;
  const endText = (after: Element | null): void => {
    const spaced = text.replaceAll(/\s+/g, " ");
    text = "";
    const showsBefore = showsSpace(before, parent);
    const showsAfter = showsSpace(after, parent);
    const words = spaced.trim();
    if (words !== "") {
      lines.push(
        JSON.stringify(
          `${showsBefore && spaced.startsWith(" ") ? " " : ""}${words}${showsAfter && spaced.endsWith(" ") ? " " : ""}`,
        ),
      );
    } else if (spaced !== "" && showsBefore && showsAfter) {
      lines.push('" "');
    }
  };
  for (const node of parent.childNodes) {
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
      ...spell(node).map((line) => `  ${line}`),
    );
  }
  endText(null);
  return lines;
};

/**
 * Spell a server's markup one node a line, so that two frameworks' can be
 * compared: text cut in pieces is whole, and what one framework writes for
 * itself is left out: comments, ids, and the names of controls.
 *
 * White space is one space, held where a line of text can show it: among
 * words, beside an element that stands in the line, and at the inner edge of
 * one whose content flows in it, as a `span`'s or a `code`'s. It is left out
 * beside an element that takes a line of its own, and at the inner edge of
 * such a one or of a box in the line, as a `button`'s. Elements are judged by
 * their names alone: a `span` that a stylesheet makes a block or a flex
 * container still counts as standing in the line, and an element in neither
 * list as taking a line of its own.
 *
 * Reads the markup in a document of its own, so it needs a DOM. Pure.
 *
 * @param markup - What the server sent.
 * @returns The spelling.
 */
export default function spellMarkup(markup: string): string {
  const { body } = new DOMParser().parseFromString(markup, "text/html");
  return spell(body).join("\n");
}
