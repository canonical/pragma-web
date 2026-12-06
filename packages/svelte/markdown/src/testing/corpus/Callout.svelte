<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";
  import text from "./text.js";

  const { title, open, children }: MarkdownTagProps = $props();
</script>

<aside class="callout" data-title={text(title)} data-open={text(open)}>{@render children?.()}</aside>
