<script lang="ts">
  import type { Snippet } from "svelte";
  import "@canonical/styles-dataviews/common/AssistiveText/styles.css";

  const {
    children,
    role,
  }: {
    children?: Snippet | undefined;
    /** Makes the text a status region, drawn before it has anything to say. */
    role?: "status" | undefined;
  } = $props();
</script>

<span class="ds assistive-text" {role}>{@render children?.()}</span>

<!-- @component
Text for assistive technology only: kept in the accessibility tree and out
of sight.
-->
