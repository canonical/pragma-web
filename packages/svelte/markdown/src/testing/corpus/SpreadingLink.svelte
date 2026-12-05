<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";

  // Spreads every prop it receives onto an `<a>`, the documented override
  // pattern, so nothing the guard lets through is filtered by the component.
  const { children, ...rest }: MarkdownTagProps = $props();
</script>

<a {...rest}>{@render children?.()}</a>
