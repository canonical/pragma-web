<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";

  // THE PATTERN NOT TO FOLLOW: spreads every prop it receives onto a
  // `<button>`, so the fuzz tests prove the guard with nothing in between.
  const { children, ...rest }: MarkdownTagProps = $props();
</script>

<button type="button" {...rest}>{@render children?.()}</button>
