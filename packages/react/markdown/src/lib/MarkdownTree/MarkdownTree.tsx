import { guardTree } from "@canonical/markdown-core/draw";
import type { ReactElement } from "react";
import { defaultComponents } from "../elements/index.js";
import toReactNode from "./toReactNode.js";
import type { MarkdownTreeProps } from "./types.js";

/**
 * Draw an HTML syntax tree read by `readMarkdown` through design-system
 * elements, with no Markdown parser in the bundle.
 *
 * The tree is not trusted, so a tree that comes back from storage can be
 * drawn as it is: `guardTree` rebuilds it first. Only text, the elements
 * `readMarkdown` produces with the properties it gives them, and the tags
 * that have an entry in `components`, with the attributes a text may write,
 * are drawn; links and image sources with an unsafe protocol lose it.
 * Drawing is synchronous.
 *
 * Renders a fragment, with no root element of its own.
 *
 * `import { MarkdownTree } from "@canonical/markdown-react";`
 */
export default function MarkdownTree({
  tree,
  components = defaultComponents,
  idPrefix,
  linkSchemes,
  tagKinds,
  limits,
  onLimit,
}: MarkdownTreeProps): ReactElement {
  let met = false;
  const guarded = guardTree(tree, {
    tagNames: components,
    idPrefix,
    linkSchemes,
    tagKinds,
    limits,
    onLimit: (limit) => {
      met = true;
      onLimit?.(limit);
    },
  });
  if (met) {
    return <></>;
  }
  return toReactNode(guarded, components) as ReactElement;
}
