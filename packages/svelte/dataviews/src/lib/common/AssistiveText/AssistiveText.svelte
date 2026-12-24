<script lang="ts">
  import type { Snippet } from "svelte";
  import "@canonical/styles-dataviews/common/AssistiveText/styles.css";

  const { children }: { children: Snippet } = $props();
</script>

<span class="ds assistive-text">{@render children()}</span>

<!-- @component
Text for assistive technology only: kept in the accessibility tree and out
of sight.
-->
