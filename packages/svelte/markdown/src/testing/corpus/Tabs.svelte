<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";

  const { children }: MarkdownTagProps = $props();
</script>

<div class="tabs">{@render children?.()}</div>
