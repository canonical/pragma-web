import type { Element, Root } from "hast";
import { toString as getText } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import { DEFAULT_LIMITS, isLimitExceeded } from "../limits/index.js";
import { readHast } from "../pipeline/index.js";
import { scanText } from "../prescan/index.js";
import { HEADING_DEPTHS } from "./constants.js";
import type { Heading } from "./types.js";

/** Tell whether an element's tag is one of the six heading tags. */
function isHeadingTag(tagName: string): tagName is keyof typeof HEADING_DEPTHS {
  return Object.hasOwn(HEADING_DEPTHS, tagName);
}

/**
 * List a Markdown document's headings, in document order, with the ids they
 * are rendered with.
 *
 * Use it to build a table of contents whose links point at the headings
 * `Markdown` renders: the ids match whether the document is rendered
 * sanitised or not, and match the ids compiled MDX gives the same headings.
 * Only headings written in the source are listed; the "Footnotes" heading
 * GitHub-flavoured Markdown generates for footnotes is not. A text past
 * `readMarkdown`'s default limits, which it refuses, has no headings.
 */
export default function extractHeadings(source: string): readonly Heading[] {
  if (scanText(source, DEFAULT_LIMITS, { tags: false }) !== undefined) {
    return [];
  }
  let tree: Root;
  try {
    // Read sanitised, as `Markdown` renders by default: a heading written in
    // raw HTML is removed by the sanitiser, so it is not listed, as it is not
    // drawn.
    tree = readHast(source, { sanitize: true });
  } catch (thrown) {
    /* v8 ignore start -- only a fault in a dependency is not a limit */
    if (isLimitExceeded(thrown)) {
      return [];
    }
    throw thrown;
    /* v8 ignore stop */
  }
  const headings: Heading[] = [];

  visit(tree, "element", (element: Element) => {
    if (!isHeadingTag(element.tagName) || element.position === undefined) {
      return;
    }
    const { id } = element.properties;
    /* v8 ignore start -- rehype-slug gives every heading a string id, and the
       source cannot carry one of its own past the sanitiser */
    if (typeof id !== "string") {
      throw new Error(`Heading <${element.tagName}> has no id`);
    }
    /* v8 ignore stop */
    headings.push({
      depth: HEADING_DEPTHS[element.tagName],
      id,
      text: getText(element),
    });
  });

  return headings;
}
