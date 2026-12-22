<script lang="ts">
  import type { MarkdownElementProps } from "../../types.js";
  import "@canonical/styles-markdown/elements/MarkdownTable/styles.css";

  const componentCssClassName = "ds markdown-table";

  const { children }: MarkdownElementProps = $props();
</script>

<table class={componentCssClassName}>{@render children?.()}</table>

<!-- @component
Renders a GitHub-flavoured Markdown table with the design system's cell
spacing and row dividers.
-->
