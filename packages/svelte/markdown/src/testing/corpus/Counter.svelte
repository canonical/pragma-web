<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";

  const { label }: MarkdownTagProps = $props();

  let count = $state(0);
</script>

<button type="button" onclick={() => (count += 1)}>{String(label)}: {count}</button>
