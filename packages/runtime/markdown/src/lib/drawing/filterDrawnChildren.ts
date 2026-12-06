import type { MarkdownContent } from "../tree/types.js";
import { TABLE_SECTIONS } from "./constants.js";

/**
 * Return the children of an element of this tag a drawer draws: all of
 * them, except the whitespace-only text directly inside a table section
 * (`TABLE_SECTIONS`), which no framework draws there.
 */
export default function filterDrawnChildren(
  tagName: string,
  children: readonly MarkdownContent[],
): readonly MarkdownContent[] {
  return TABLE_SECTIONS.has(tagName)
    ? children.filter(
        (child) =>
          !(child.type === "text" && /^[\t\n\f\r ]*$/.test(child.value)),
      )
    : children;
}
