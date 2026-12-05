import { guardTree } from "@canonical/markdown-core/draw";
import { type Components, toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ReactElement } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { defaultComponents } from "../elements/index.js";
import type { MarkdownTreeProps } from "./types.js";

/**
 * Draw an HTML syntax tree read by `readMarkdown` through design-system
 * elements, with no Markdown parser in the bundle.
 *
 * The tree is not trusted, so a tree that comes back from storage can be
 * drawn as it is. Only text and the elements `readMarkdown` produces, or that
 * have an entry in `components`, are drawn; event-handler attributes are
 * dropped, and links and image sources with an unsafe protocol are emptied.
 * Drawing is synchronous.
 *
 * Renders a fragment, with no root element of its own.
 *
 * `import { MarkdownTree } from "@canonical/markdown-react";`
 */
export default function MarkdownTree({
  tree,
  components = defaultComponents,
  sanitize = true,
}: MarkdownTreeProps): ReactElement {
  const guarded = guardTree(tree, {
    tagNames: Object.keys(components),
    sanitize,
  });
  return toJsxRuntime(guarded, {
    Fragment,
    components: components as Components,
    ignoreInvalidStyle: true,
    jsx,
    jsxs,
    passKeys: true,
    passNode: true,
  });
}
