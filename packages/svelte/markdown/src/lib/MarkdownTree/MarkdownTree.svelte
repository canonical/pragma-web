<script lang="ts">
  import { guardTree } from "@canonical/markdown-core/draw";
  import { defaultComponents } from "../elements/index.js";
  import MarkdownNodes from "./MarkdownNodes.svelte";
  import type { MarkdownTreeProps } from "./types.js";

  const { tree, components = defaultComponents }: MarkdownTreeProps = $props();

  // A key whose entry is `undefined` names no component, so its tag is not
  // drawn.
  const guarded = $derived(
    guardTree(tree, {
      tagNames: Object.keys(components).filter(
        (key) => (components as Record<string, unknown>)[key] !== undefined,
      ),
    }),
  );
</script>

<MarkdownNodes nodes={guarded.children} {components} />

<!-- @component
Draws an HTML syntax tree read by `readMarkdown` through design-system
elements, with no Markdown parser in its module graph.

The tree is not trusted, so a tree that comes back from storage can be drawn
as it is: `guardTree` from `@canonical/markdown-core/draw` rebuilds it from
what is safe to draw before anything is drawn, the same way for every tree.
Only text, the elements `readMarkdown` produces with the properties it gives
them, and the tags that have a component in `components`, with the attributes
a text may write, are drawn; links and image sources with an unsafe protocol
are emptied. Drawing is synchronous, on the server as in the
browser.

Draws the tree's elements with no root element of its own.

`import { MarkdownTree } from "@canonical/markdown-svelte";`

## Example Usage
```svelte
<MarkdownTree tree={JSON.parse(storedTree)} {components} />
```
-->
