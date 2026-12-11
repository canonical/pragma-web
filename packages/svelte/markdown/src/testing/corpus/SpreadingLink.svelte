<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";

  // THE PATTERN NOT TO FOLLOW: spreads every prop it receives onto an `<a>`,
  // so whatever a text writes reaches the element. The hostile corpus is
  // drawn with it to prove the guard leaves nothing that runs even then.
  const { children, ...rest }: MarkdownTagProps = $props();
</script>

<a {...rest}>{@render children?.()}</a>
