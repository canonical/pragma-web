<script lang="ts">
  import { readMarkdown } from "@canonical/markdown-core";
  import { defaultComponents } from "../elements/index.js";
  import { MarkdownTree } from "../MarkdownTree/index.js";
  import type { MarkdownProps } from "./types.js";

  const {
    source,
    components = defaultComponents,
    sanitize = true,
    idPrefix,
    linkSchemes,
    tagKinds,
    limits,
  }: MarkdownProps = $props();

  const tree = $derived(
    readMarkdown(source, {
      sanitize,
      tags: components,
      idPrefix,
      linkSchemes,
      tagKinds,
      limits,
    }).tree,
  );
</script>

<MarkdownTree {tree} {components} {idPrefix} {linkSchemes} {tagKinds} {limits} />

<!-- @component
Renders a Markdown document through design-system elements: `readMarkdown`
from `@canonical/markdown-core`, followed by `MarkdownTree`.

The document is parsed as GitHub-flavoured Markdown with admonitions, its
headings get `user-content-` ids, and raw HTML in it is removed, or shown as
text when `sanitize` is `false`; it never becomes live. Links and image
sources with an unsafe protocol are emptied either way. The capitalised keys of `components` are the tags the text may use; a
text with a problem in its tags renders as plain Markdown, silently
(`readMarkdown` returns the problems). Rendering is synchronous, so the same
markup comes out of a server render as out of the browser.

Draws the document's elements with no root element of its own.

`import { Markdown } from "@canonical/markdown-svelte";`

## Example Usage
```svelte
<article>
  <Markdown source={notes} />
</article>
```
-->
