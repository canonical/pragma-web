<script lang="ts">
  import MarkdownNodes from "./MarkdownNodes.svelte";
  import toDrawnNodes from "./toDrawnNodes.js";
  import type { MarkdownNodesProps } from "./types.js";

  const { nodes, components }: MarkdownNodesProps = $props();

  // How each node is drawn, decided once, so the markup holds one branch per
  // node and as few hydration markers as Svelte allows.
  const drawn = $derived(toDrawnNodes(nodes, components));
</script>

<!--
  An element is drawn with each attribute set by name, never by spreading a
  bag of properties from the tree. A tag's attributes are open-ended, named by
  the text, so they are spread into its component's props, where each
  arrives as a prop of its own; they never reach an element unless the
  component sets them. The casts only satisfy the element typings: the tag is
  any element Markdown produces, and `align` is the value the guard kept.
-->
{#each drawn as node, index (index)}{#if node.kind === "text"}{node.value}{:else if node.kind === "tag"}{#snippet tagContent()}<MarkdownNodes nodes={node.children} {components} />{/snippet}<node.component {...node.props} children={node.children.length > 0 ? tagContent : undefined} />{:else if node.kind === "override"}{@const a = node.attributes}{#snippet content()}<MarkdownNodes nodes={node.children} {components} />{/snippet}<node.component id={a.id} class={a.class} href={a.href} title={a.title} src={a.src} alt={a.alt} align={a.align as "left" | undefined} type={a.type} checked={a.checked} disabled={a.disabled} start={a.start} data-footnote-ref={a["data-footnote-ref"]} data-footnote-backref={a["data-footnote-backref"]} data-footnotes={a["data-footnotes"]} data-admonition={a["data-admonition"]} aria-describedby={a["aria-describedby"]} aria-label={a["aria-label"]} children={node.children.length > 0 ? content : undefined} />{:else}{@const a = node.attributes}{#if node.children.length > 0}<svelte:element this={node.tagName as "a" | "img" | "input" | "ol" | "td"} id={a.id} class={a.class} href={a.href} title={a.title} src={a.src} alt={a.alt} align={a.align as "left" | undefined} type={a.type} checked={a.checked} disabled={a.disabled} start={a.start} data-footnote-ref={a["data-footnote-ref"]} data-footnote-backref={a["data-footnote-backref"]} data-footnotes={a["data-footnotes"]} data-admonition={a["data-admonition"]} aria-describedby={a["aria-describedby"]} aria-label={a["aria-label"]}><MarkdownNodes nodes={node.children} {components} /></svelte:element>{:else}<svelte:element this={node.tagName as "a" | "img" | "input" | "ol" | "td"} id={a.id} class={a.class} href={a.href} title={a.title} src={a.src} alt={a.alt} align={a.align as "left" | undefined} type={a.type} checked={a.checked} disabled={a.disabled} start={a.start} data-footnote-ref={a["data-footnote-ref"]} data-footnote-backref={a["data-footnote-backref"]} data-footnotes={a["data-footnotes"]} data-admonition={a["data-admonition"]} aria-describedby={a["aria-describedby"]} aria-label={a["aria-label"]} />{/if}{/if}{/each}

<!-- @component
Draws a list of nodes of a guarded HTML syntax tree: text as text, a tag by
its component, and an HTML element by the component that overrides it, as
another tag, or as itself, with the attributes Markdown produces set one by
one. Internal to `MarkdownTree`, which guards the tree first.
-->
