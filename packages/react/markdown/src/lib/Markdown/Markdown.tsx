import { readMarkdown } from "@canonical/markdown-core";
import type { ReactElement } from "react";
import { defaultComponents } from "../elements/index.js";
import { MarkdownTree } from "../MarkdownTree/index.js";
import type { MarkdownProps } from "./types.js";

/**
 * Render a Markdown document through design-system elements: `readMarkdown`
 * followed by `MarkdownTree`.
 *
 * The document is parsed as GitHub-flavoured Markdown with admonitions and
 * its headings get `user-content-` ids. Raw HTML is removed, or shown as
 * text when `sanitize` is `false`; links and image sources with an unsafe
 * protocol lose it either way. The capitalised keys of `components` are the tags the text may use;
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
  idPrefix,
  linkSchemes,
  tagKinds,
  limits,
}: MarkdownProps): ReactElement {
  const { tree } = readMarkdown(source, {
    sanitize,
    tags: components,
    idPrefix,
    linkSchemes,
    tagKinds,
    limits,
  });
  return (
    <MarkdownTree
      tree={tree}
      components={components}
      idPrefix={idPrefix}
      linkSchemes={linkSchemes}
      tagKinds={tagKinds}
      limits={limits}
    />
  );
}
