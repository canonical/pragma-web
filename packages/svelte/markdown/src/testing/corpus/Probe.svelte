<script lang="ts">
  import type { MarkdownElementProps } from "../../lib/index.js";

  // An element override that draws its children in an element of its own.
  const { children }: MarkdownElementProps<"em"> = $props();
</script>

<i class="probe">{@render children?.()}</i>
