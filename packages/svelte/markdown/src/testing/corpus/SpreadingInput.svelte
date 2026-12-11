<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";

  // THE PATTERN NOT TO FOLLOW: spreads every prop it receives onto an
  // `<input>`, which takes no children.
  const { children: _children, ...rest }: MarkdownTagProps = $props();
</script>

<input {...rest} />
