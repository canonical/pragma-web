import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { urlAttributes } from "html-url-attributes";
import type { ReactElement } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { visit } from "unist-util-visit";
import { defaultComponents } from "../elements/index.js";
import { sanitizeUrl } from "../urls/index.js";
import { SANITIZED_PROCESSOR, UNSANITIZED_PROCESSOR } from "./constants.js";
import type { MarkdownProps } from "./types.js";

/**
 * Make a freshly built HTML syntax tree safe to draw, in place: show raw HTML
 * as literal text, and empty every URL attribute whose protocol is not safe.
 */
function guardTree(tree: Root): void {
  visit(tree, (node, index, parent) => {
    if (node.type === "raw" && parent && index !== undefined) {
      parent.children[index] = { type: "text", value: node.value };
      return;
    }
    if (node.type !== "element") {
      return;
    }
    for (const [attribute, tagNames] of Object.entries(urlAttributes)) {
      if (
        Object.hasOwn(node.properties, attribute) &&
        (tagNames === null || tagNames.includes(node.tagName))
      ) {
        node.properties[attribute] = sanitizeUrl(
          String(node.properties[attribute] || ""),
        );
      }
    }
  });
}

/**
 * Render a Markdown document through design-system elements.
 *
 * The document is parsed as GitHub-flavoured Markdown with admonitions, its
 * headings get `user-content-` ids, and it is sanitised unless `sanitize` is
 * `false`. Links and image sources with an unsafe protocol are emptied either
 * way. Rendering is synchronous, so the same markup comes out of a server
 * render as out of the client.
 *
 * Renders a fragment, with no root element of its own.
 *
 * `import { Markdown } from "@canonical/react-markdown";`
 */
export default function Markdown({
  source,
  components = defaultComponents,
  sanitize = true,
}: MarkdownProps): ReactElement {
  const processor = sanitize ? SANITIZED_PROCESSOR : UNSANITIZED_PROCESSOR;
  const tree: Root = processor.runSync(processor.parse(source));
  guardTree(tree);
  return toJsxRuntime(tree, {
    Fragment,
    components,
    ignoreInvalidStyle: true,
    jsx,
    jsxs,
    passKeys: true,
    passNode: true,
  });
}
