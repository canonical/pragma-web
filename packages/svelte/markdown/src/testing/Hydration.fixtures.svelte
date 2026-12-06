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
    generatedIdPrefix = false,
  }: HydrationFixtureProps = $props();

  // An id prefix from `$props.id()`, the same on the server and in the
  // browser, ending with the hyphen an id prefix needs.
  const uid = $props.id();
  const idPrefix = $derived(generatedIdPrefix ? `${uid}-` : undefined);

  const components = $derived(fixtureComponents[tags]);
  // A tree read when the text was saved, stored as JSON and read back, or a
  // stored tree given as it is.
  const drawnTree = $derived(
    tree !== undefined
      ? (tree as MarkdownRoot)
      : stored
        ? (JSON.parse(
            JSON.stringify(
              readMarkdown(source, {
                sanitize,
                tags: components,
                tagKinds,
                idPrefix,
              }).tree,
            ),
          ) as MarkdownRoot)
        : undefined,
  );
</script>

<article>{#if drawnTree}<MarkdownTree tree={drawnTree} {components} {tagKinds} {idPrefix} />{:else}<Markdown {source} {components} {sanitize} {tagKinds} {idPrefix} />{/if}</article>
