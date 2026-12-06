<script lang="ts">
  import type { MarkdownTagProps } from "../../lib/index.js";
  import text from "./text.js";

  const { icon, size, iconSet, children }: MarkdownTagProps = $props();
</script>

<i class="icon" data-name={text(icon)} data-size={text(size)} data-set={text(iconSet)}>{@render children?.()}</i>
