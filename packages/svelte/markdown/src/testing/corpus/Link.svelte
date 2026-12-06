<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";
  import text from "./text.js";

  const { href, children }: MarkdownTagProps = $props();
</script>

<a class="link" href={text(href)}>{@render children?.()}</a>
