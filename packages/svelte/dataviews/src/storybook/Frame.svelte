<script lang="ts">
  import type { Snippet } from "svelte";

  const {
    class: className,
    style,
    dir,
    children,
  }: {
    /** The frame's class, such as the `app` scope. */
    class?: string | undefined;
    /** The frame's own style: a width, a height, a layout. */
    style?: string | undefined;
    /** The direction the frame's text runs in. */
    dir?: "rtl" | undefined;
    children: Snippet;
  } = $props();
</script>

<div class={className} {style} {dir}>{@render children()}</div>

<!-- @component
What a story stands in: the application scope, a frame of a given size, as a
page layout would be, or text that runs right to left.
-->
