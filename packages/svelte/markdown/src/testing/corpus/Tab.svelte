<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";
  import text from "./text.js";

  const { label, children }: MarkdownTagProps = $props();
</script>

<section class="tab" data-label={text(label)}>{@render children?.()}</section>
