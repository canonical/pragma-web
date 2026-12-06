<script lang="ts">
  import { Button } from "@canonical/svelte-ds-global";
  import type { MarkdownTagProps } from "../types.js";

  // An interactive tag: a button that counts its clicks.
  const { label }: MarkdownTagProps = $props();

  let count = $state(0);
</script>

<Button onclick={() => (count += 1)}>{typeof label === "string" ? label : "Clicks"}: {count}</Button>
