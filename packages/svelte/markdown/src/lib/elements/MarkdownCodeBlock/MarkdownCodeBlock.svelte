<script lang="ts">
  import type { MarkdownElementProps } from "../../types.js";
  import "./styles.css";

  const componentCssClassName = "ds markdown-code-block";

  const { children, id, class: className }: MarkdownElementProps = $props();
</script>

<pre class={[componentCssClassName, "p", "code", className]} {id}>{@render children?.()}</pre>

<!-- @component
Renders a fenced Markdown code block: a scrollable, monospace `<pre>` on the
code surface, around the block's `<code>`.
-->
