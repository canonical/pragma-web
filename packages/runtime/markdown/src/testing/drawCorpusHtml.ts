import filterDrawnChildren from "../lib/drawing/filterDrawnChildren.js";
import toAttributeName from "../lib/drawing/toAttributeName.js";
import { VOID_ELEMENTS } from "../lib/guardTree/constants.js";
import type {
  MarkdownContent,
  MarkdownElement,
  MarkdownPropertyValue,
  MarkdownRoot,
} from "../lib/tree/types.js";

/**
 * What each corpus tag draws: the element, its class, and which attribute
 * each of its own attributes is drawn as, in order.
 */
const CORPUS_ELEMENTS: Readonly<
  Record<
    string,
    {
      readonly tagName: string;
      readonly className: string;
      readonly attributes: readonly (readonly [string, string])[];
      readonly content: boolean;
    }
  >
> = {
  Callout: {
    tagName: "aside",
    className: "callout",
    attributes: [
      ["title", "data-title"],
      ["open", "data-open"],
    ],
    content: true,
  },
  Icon: {
    tagName: "i",
    className: "icon",
    attributes: [
      ["icon", "data-name"],
      ["size", "data-size"],
      ["iconSet", "data-set"],
    ],
    content: true,
  },
  Tabs: { tagName: "div", className: "tabs", attributes: [], content: true },
  Tab: {
    tagName: "section",
    className: "tab",
    attributes: [["label", "data-label"]],
    content: true,
  },
  Link: {
    tagName: "a",
    className: "link",
    attributes: [["href", "href"]],
    content: true,
  },
  Badge: {
    tagName: "span",
    className: "badge",
    attributes: [["count", "data-count"]],
    content: false,
  },
};

/** The HTML attributes that are present or absent, with no value of their own. */
const BOOLEAN_ATTRIBUTES: ReadonlySet<string> = new Set([
  "checked",
  "disabled",
]);

/** Escape text for HTML. */
function escapeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Escape an attribute's value for HTML, in double quotes. */
function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

/** Write one attribute, or nothing for an absent or false one. */
function writeAttribute(name: string, value: MarkdownPropertyValue): string {
  if (value === undefined || value === null || value === false) {
    return "";
  }
  if (BOOLEAN_ATTRIBUTES.has(name)) {
    return ` ${name}=""`;
  }
  const text = Array.isArray(value) ? value.join(" ") : String(value);
  return ` ${name}="${escapeAttribute(text)}"`;
}

/** Write an element: an HTML element as itself, a corpus tag as it draws. */
function writeElement(element: MarkdownElement): string {
  const corpus = Object.hasOwn(CORPUS_ELEMENTS, element.tagName)
    ? CORPUS_ELEMENTS[element.tagName]
    : undefined;
  let tagName = element.tagName;
  let attributes = "";
  let content = true;
  if (corpus === undefined) {
    for (const [name, value] of Object.entries(element.properties)) {
      attributes += writeAttribute(toAttributeName(name), value);
    }
  } else {
    tagName = corpus.tagName;
    attributes = writeAttribute("class", corpus.className);
    for (const [property, attribute] of corpus.attributes) {
      attributes += writeAttribute(attribute, element.properties[property]);
    }
    content = corpus.content;
  }
  if (VOID_ELEMENTS.has(tagName)) {
    return `<${tagName}${attributes}>`;
  }
  const children = content
    ? writeNodes(filterDrawnChildren(element.tagName, element.children))
    : "";
  return `<${tagName}${attributes}>${children}</${tagName}>`;
}

/** Write a list of nodes. */
function writeNodes(nodes: readonly MarkdownContent[]): string {
  return nodes
    .map((node) =>
      node.type === "text" ? escapeText(node.value) : writeElement(node),
    )
    .join("");
}

/**
 * Write a guarded tree as the canonical HTML the corpus expects of it: each
 * HTML element as itself, its properties as attributes in the tree's order
 * (`toAttributeName`), a list joined with spaces, `checked` and `disabled`
 * present or absent, a void element with no closing tag; each corpus tag as
 * the corpus component of its name draws it; text and values escaped; the
 * whitespace a table section cannot hold left out (`filterDrawnChildren`).
 *
 * The corpus's `html` is this function's output, so it names no framework's
 * way of writing HTML: a drawer compares the HTML it draws with it as parsed
 * markup (attribute order and escaping aside), or draws the tree with this
 * function's rules.
 */
export function drawCorpusHtml(tree: MarkdownRoot): string {
  return writeNodes(tree.children);
}
