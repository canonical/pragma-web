import { readMarkdown } from "@canonical/markdown-core";
import type { ReactElement } from "react";
import { defaultComponents } from "../elements/index.js";
import { MarkdownTree } from "../MarkdownTree/index.js";
import type { MarkdownProps } from "./types.js";

/**
 * Render a Markdown document through design-system elements: `readMarkdown`
 * followed by `MarkdownTree`.
 *
 * The document is parsed as GitHub-flavoured Markdown with admonitions, its
 * headings get `user-content-` ids, and it is sanitised unless `sanitize` is
 * `false`. Links and image sources with an unsafe protocol are emptied either
 * way. The capitalised keys of `components` are the tags the text may use;
 * a text with a problem in its tags renders as plain Markdown, silently
 * (`readMarkdown` returns the problems). Rendering is synchronous, so the same markup comes out of a server
 * render as out of the client.
 *
 * Renders a fragment, with no root element of its own.
 *
 * `import { Markdown } from "@canonical/markdown-react";`
 */
export default function Markdown({
  source,
  components = defaultComponents,
  sanitize = true,
}: MarkdownProps): ReactElement {
  const { tree } = readMarkdown(source, {
    sanitize,
    tags: Object.keys(components),
  });
  return (
    <MarkdownTree tree={tree} components={components} sanitize={sanitize} />
  );
}
