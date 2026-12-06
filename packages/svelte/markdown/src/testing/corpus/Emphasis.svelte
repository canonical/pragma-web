<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";

  // A tag that draws phrasing content, since tags sit inside paragraphs.
  const { children }: MarkdownTagProps = $props();
</script>

<em>{@render children?.()}</em>
