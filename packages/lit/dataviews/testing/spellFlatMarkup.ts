import { createRequire } from "node:module";

/** The DOM the page project's tests have: here it only reads markup. */
type Reader = {
  JSDOM: new (
    markup: string,
  ) => { readonly window: { readonly document: Document } };
};

const require = createRequire(import.meta.url);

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
 * What stands in the markup of one framework alone: an element's own id and
 * its name as a part, and the name a control is given its focus back by.
 */
const OWN = new Set(["id", "part", "data-control"]);

const spellAttribute = ({ name, value }: Attr): string => {
  if (REFERENCES.has(name)) {
    return ` ${name}`;
  }
  switch (name) {
    case "class":
      return ` class="${value.trim().split(/\s+/).sort().join(" ")}"`;
    case "style":
      return ` style="${value.replaceAll(/\s*([:;])\s*/g, "$1")}"`;
    case "checked":
    case "selected":
      return ` ${name}`;
    default:
      return ` ${name}="${value}"`;
  }
};

const isElement = (node: Node): node is Element => node.nodeType === 1;

/** The nodes a slot shows: those given to it, or else its own. */
const listSlotted = (
  slot: Element,
  given: readonly Node[],
): readonly Node[] => {
  const name = slot.getAttribute("name");
  const taken = given.filter(
    (node) => (isElement(node) ? node.getAttribute("slot") : null) === name,
  );
  return taken.length === 0 ? [...slot.childNodes] : taken;
};

/** The nodes as a page shows them: no host, slot, sheet or comment. */
const flatten = (
  nodes: readonly Node[],
  given: readonly Node[] = [],
): readonly Node[] =>
  nodes.flatMap((node) => {
    if (!isElement(node)) {
      return node.nodeType === 3 ? [node] : [];
    }
    if (node.localName === "style") {
      return [];
    }
    if (node.localName === "slot") {
      return flatten(listSlotted(node, given));
    }
    if (!node.localName.includes("-")) {
      return [node];
    }
    const own = [...node.childNodes];
    const root = own.find(
      (child): child is HTMLTemplateElement =>
        isElement(child) && child.hasAttribute("shadowrootmode"),
    );
    return root === undefined
      ? flatten(own, given)
      : flatten(
          [...root.content.childNodes],
          own.filter((child) => child !== root),
        );
  });

const spell = (
  nodes: readonly Node[],
  given: readonly Node[],
): readonly string[] => {
  const lines: string[] = [];
  let text = "";
  const endText = (): void => {
    const words = text.replaceAll(/\s+/g, " ").trim();
    if (words !== "") {
      lines.push(JSON.stringify(words));
    }
    text = "";
  };
  for (const node of flatten(nodes, given)) {
    if (!isElement(node)) {
      text += node.textContent ?? "";
      continue;
    }
    endText();
    const attributes = [...node.attributes]
      .filter(({ name }) => !OWN.has(name))
      .map(spellAttribute)
      .sort();
    lines.push(
      `<${node.localName}${attributes.join("")}>`,
      ...spell([...node.childNodes], given).map((line) => `  ${line}`),
    );
  }
  endText();
  return lines;
};

/**
 * Spell a server's markup as the page it shows, one node a line, so that two
 * frameworks' can be compared: a custom element is what it draws, a slot is
 * what it is given, text cut in pieces is whole, and what one framework
 * writes for itself is left out: comments, sheets, ids, and the names of
 * parts and controls. Runs in Node, with no DOM of its own. Pure.
 *
 * @param markup - What the server sent.
 * @returns The spelling.
 */
export default function spellFlatMarkup(markup: string): string {
  const { JSDOM }: Reader = require("jsdom");
  const { body } = new JSDOM(markup).window.document;
  return spell([...body.childNodes], []).join("\n");
}
