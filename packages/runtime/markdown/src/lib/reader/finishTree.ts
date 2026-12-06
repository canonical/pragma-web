import { isUrlAttribute } from "../attributes/index.js";
import isTagName from "../tags/isTagName.js";
import type { MarkdownContent, MarkdownRoot } from "../tree/types.js";
import { hasLinkScheme, sanitizeUrlProperties } from "../urls/index.js";
import isSanitizedUrl from "../urls/isSanitizedUrl.js";
import type { BuildElement, BuildNode } from "./types.js";

/**
 * Finish a built tree, without recursion: remove raw HTML when sanitising
 * and show it as text otherwise; when sanitising, remove a link's or an
 * image's URL whose protocol the sanitiser refuses (`isSanitizedUrl`);
 * remove every unsafe URL either way (`sanitizeUrlProperties`). Returns the
 * tree, or `undefined` when an element nests deeper than `maxDepth`.
 *
 * @note Finishes the nodes it is given in place, which the reader has just
 * built.
 */
export default function finishTree(
  children: BuildNode[],
  {
    sanitize,
    maxDepth,
    linkSchemes,
  }: {
    readonly sanitize: boolean;
    readonly maxDepth: number;
    readonly linkSchemes: ReadonlySet<string>;
  },
): MarkdownRoot | undefined {
  const pending: [BuildNode[], number][] = [[children, 0]];
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    const [nodes, depth] = next;
    let kept = 0;
    for (const node of nodes) {
      if (node.type === "raw") {
        if (!sanitize) {
          nodes[kept] = { type: "text", value: node.value };
          kept += 1;
        }
        continue;
      }
      if (node.type === "element") {
        if (depth + 1 > maxDepth) {
          return undefined;
        }
        finishProperties(node, sanitize, linkSchemes);
        pending.push([node.children, depth + 1]);
      }
      nodes[kept] = node;
      kept += 1;
    }
    nodes.length = kept;
  }
  return { type: "root", children: children as MarkdownContent[] };
}

/**
 * Finish the URL properties of one element, in place. A tag's attributes
 * are checked when the text is read, and a refused one is an error, so the
 * sanitiser's protocol rule applies to the elements Markdown produces only.
 * A link whose URL uses one of `linkSchemes` keeps it as written.
 */
function finishProperties(
  element: BuildElement,
  sanitize: boolean,
  linkSchemes: ReadonlySet<string>,
): void {
  const { href, ...others } = element.properties;
  const listed =
    element.tagName === "a" &&
    typeof href === "string" &&
    hasLinkScheme(href, linkSchemes);
  const properties = listed ? others : element.properties;
  if (sanitize && !isTagName(element.tagName)) {
    for (const [name, value] of Object.entries(properties)) {
      if (isUrlAttribute(name) && !isSanitizedUrl(name, String(value))) {
        delete properties[name];
      }
    }
  }
  element.properties = listed
    ? { href, ...sanitizeUrlProperties(properties) }
    : sanitizeUrlProperties(properties);
}
