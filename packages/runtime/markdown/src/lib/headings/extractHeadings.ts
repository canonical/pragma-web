import readMarkdown from "../readMarkdown/readMarkdown.js";
import type { MarkdownContent } from "../tree/types.js";
import { HEADING_DEPTHS, HEADING_ID_PREFIX } from "./constants.js";
import getText from "./getText.js";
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
  const { tree } = readMarkdown(source);
  const headings: Heading[] = [];
  const pending: MarkdownContent[] = [...tree.children].reverse();
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (node.type !== "element") {
      continue;
    }
    const { id } = node.properties;
    if (
      isHeadingTag(node.tagName) &&
      typeof id === "string" &&
      id.startsWith(HEADING_ID_PREFIX)
    ) {
      headings.push({
        depth: HEADING_DEPTHS[node.tagName],
        id,
        text: getText(node),
      });
    }
    for (let index = node.children.length - 1; index >= 0; index -= 1) {
      pending.push(node.children[index] as MarkdownContent);
    }
  }
  return headings;
}
