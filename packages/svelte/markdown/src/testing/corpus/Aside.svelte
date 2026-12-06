<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";

  // A tag that draws its children and none of its attributes.
  const { children }: MarkdownTagProps = $props();
</script>

<aside>{@render children?.()}</aside>
