<script lang="ts">
  import type { MarkdownElementProps } from "../../types.js";
  import "@canonical/styles-markdown/elements/MarkdownCodeBlock/styles.css";

  const componentCssClassName = "ds markdown-code-block";

  const { children }: MarkdownElementProps = $props();
</script>

<pre class={[componentCssClassName, "p", "code"]}>{@render children?.()}</pre>

<!-- @component
Renders a fenced Markdown code block: a scrollable, monospace `<pre>` on the
code surface, around the block's `<code>`.
-->
