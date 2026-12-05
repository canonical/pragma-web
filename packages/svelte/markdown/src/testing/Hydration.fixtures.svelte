<script lang="ts">
  import { readMarkdown } from "@canonical/markdown-core";
  import { Markdown, MarkdownTree } from "../lib/index.js";
  import { fixtureComponents } from "./fixtureComponents.js";
  import type { HydrationFixtureProps } from "./types.js";

  const {
    source,
    tags,
    stored = false,
    sanitize = true,
  }: HydrationFixtureProps = $props();

  const components = $derived(fixtureComponents[tags]);
  // A tree read when the text was saved, stored as JSON and read back.
  const tree = $derived(
    stored
      ? JSON.parse(
          JSON.stringify(
            readMarkdown(source, { sanitize, tags: Object.keys(components) })
              .tree,
          ),
        )
      : undefined,
  );
</script>

<article>{#if tree}<MarkdownTree {tree} {components} {sanitize} />{:else}<Markdown {source} {components} {sanitize} />{/if}</article>
