<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";
  import text from "./text.js";

  const { count }: MarkdownTagProps = $props();
</script>

<span class="badge" data-count={text(count)}></span>
