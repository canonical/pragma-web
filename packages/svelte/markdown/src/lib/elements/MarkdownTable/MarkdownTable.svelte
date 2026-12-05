<script lang="ts">
  import type { MarkdownElementProps } from "../../types.js";
  import "./styles.css";

  const componentCssClassName = "ds markdown-table";

  const {
    children,
    class: className,
    ...rest
  }: MarkdownElementProps<"table"> = $props();
</script>

<table class={[componentCssClassName, className]} {...rest}>{@render children?.()}</table>

<!-- @component
Renders a GitHub-flavoured Markdown table with the design system's cell
spacing and row dividers.
-->
