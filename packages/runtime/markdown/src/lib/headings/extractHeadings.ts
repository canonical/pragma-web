import guardTree from "../guardTree/guardTree.js";
import type { GuardTreeOptions } from "../guardTree/types.js";
import type { MarkdownContent } from "../tree/types.js";
import { HEADING_DEPTHS } from "./constants.js";
import getText from "./getText.js";
import type { Heading } from "./types.js";

/** Tell whether an element's tag is one of the six heading tags. */
function isHeadingTag(tagName: string): tagName is keyof typeof HEADING_DEPTHS {
  return Object.hasOwn(HEADING_DEPTHS, tagName);
}

/**
 * Tell whether a node is the footnotes section, whose own heading, the one
 * GitHub-flavoured Markdown generates, is not one of the text's.
 */
function isFootnotes(node: MarkdownContent): boolean {
  return node.type === "element" && node.properties.dataFootnotes === true;
}

/**
 * List the headings of a tree `readMarkdown` returned, in document order,
 * with the ids they are drawn with: each heading that carries an id.
 *
 * Use it to build a table of contents whose links point at the headings a
 * drawer draws from the same tree. It reads the tree, not the text, so it
 * follows whatever options the text was read with (its tags, its limits,
 * its id prefix), and it needs no parser, so it can list the headings of a
 * stored tree. The tree is guarded first (`guardTree`, with the same
 * options a drawer gives it), so it lists only headings a drawer draws, with
 * ids it keeps, and a tree that is not one, or whose nodes repeat, cannot
 * hang or break it. The "Footnotes" heading generated for footnotes is not
 * listed.
 */
export default function extractHeadings(
  tree: unknown,
  options: GuardTreeOptions = {},
): readonly Heading[] {
  const headings: Heading[] = [];
  const pending: MarkdownContent[] = [
    ...guardTree(tree, options).children,
  ].reverse();
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (node.type !== "element") {
      continue;
    }
    const { id } = node.properties;
    if (isHeadingTag(node.tagName) && typeof id === "string") {
      headings.push({
        depth: HEADING_DEPTHS[node.tagName],
        id,
        text: getText(node),
      });
    }
    const children = isFootnotes(node)
      ? node.children.filter(
          (child) => !(child.type === "element" && child.tagName === "h2"),
        )
      : node.children;
    for (const child of [...children].reverse()) {
      pending.push(child);
    }
  }
  return headings;
}
