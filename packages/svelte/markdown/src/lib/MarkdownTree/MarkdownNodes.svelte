<script lang="ts">
  import MarkdownNodes from "./MarkdownNodes.svelte";
  import toDrawnNodes from "./toDrawnNodes.js";
  import type { MarkdownNodesProps } from "./types.js";

  const { nodes, components }: MarkdownNodesProps = $props();

  // How each node is drawn, decided once, so the markup holds one branch per
  // node and as few hydration markers as Svelte allows.
  const drawn = $derived(toDrawnNodes(nodes, components));
</script>

{#each drawn as node, index (index)}{#if node.kind === "text"}{node.value}{:else if node.kind === "component"}{#snippet content()}<MarkdownNodes nodes={node.children} {components} />{/snippet}<node.component {...node.attributes} children={node.children.length > 0 ? content : undefined} />{:else if node.children.length > 0}<svelte:element this={node.tagName} {...node.attributes}><MarkdownNodes nodes={node.children} {components} /></svelte:element>{:else}<svelte:element this={node.tagName} {...node.attributes} />{/if}{/each}

<!-- @component
Draws a list of nodes of a guarded HTML syntax tree: text as text, and each
element through the entry of the components map for its tag, as a component
that receives its attributes and its content as the `children` snippet, as
another tag, or as itself. Internal to `MarkdownTree`, which guards the tree
first.
-->
