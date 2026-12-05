<script lang="ts">
  import type { MarkdownElementProps } from "../../types.js";
  import "./styles.css";

  const componentCssClassName = "ds markdown-table";

  const { children, id, class: className }: MarkdownElementProps = $props();
</script>

<table class={[componentCssClassName, className]} {id}>{@render children?.()}</table>

<!-- @component
Renders a GitHub-flavoured Markdown table with the design system's cell
spacing and row dividers.
-->
