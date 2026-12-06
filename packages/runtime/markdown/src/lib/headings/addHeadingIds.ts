import GithubSlugger from "github-slugger";
import type { BuildNode } from "../reader/types.js";
import { HEADING_ID_PREFIX } from "./constants.js";
import getText from "./getText.js";

/** Matches the tag name of a heading. */
const HEADING = /^h[1-6]$/;

/**
 * Give every heading of a tree that has no id one: the reading's id prefix,
 * `HEADING_ID_PREFIX` and GitHub's slug of its text, with `-1`, `-2`, … for
 * repeated slugs, in document order. Walks without recursion.
 *
 * @note Sets the ids on the nodes it is given, which the reader has just
 * built.
 */
export default function addHeadingIds(
  children: readonly BuildNode[],
  idPrefix: string,
): void {
  const slugger = new GithubSlugger();
  const pending: BuildNode[] = [...children].reverse();
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (node.type !== "element") {
      continue;
    }
    if (HEADING.test(node.tagName) && !node.properties.id) {
      node.properties.id =
        idPrefix + HEADING_ID_PREFIX + slugger.slug(getText(node));
    }
    for (let index = node.children.length - 1; index >= 0; index -= 1) {
      pending.push(node.children[index] as BuildNode);
    }
  }
}
