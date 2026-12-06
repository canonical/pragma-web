<script lang="ts">
  import { type MarkdownRoot, readMarkdown } from "@canonical/markdown-core";
  import { Markdown, MarkdownTree } from "../lib/index.js";
  import { fixtureComponents } from "./fixtureComponents.js";
  import type { HydrationFixtureProps } from "./types.js";

  const {
    source = "",
    tree,
    tags,
    stored = false,
    sanitize = true,
    tagKinds,
  }: HydrationFixtureProps = $props();

  const components = $derived(fixtureComponents[tags]);
  // A tree read when the text was saved, stored as JSON and read back, or a
  // stored tree given as it is.
  const drawnTree = $derived(
    tree !== undefined
      ? (tree as MarkdownRoot)
      : stored
        ? (JSON.parse(
            JSON.stringify(
              readMarkdown(source, { sanitize, tags: components, tagKinds })
                .tree,
            ),
          ) as MarkdownRoot)
        : undefined,
  );
</script>

<article>{#if drawnTree}<MarkdownTree tree={drawnTree} {components} {tagKinds} />{:else}<Markdown {source} {components} {sanitize} {tagKinds} />{/if}</article>
