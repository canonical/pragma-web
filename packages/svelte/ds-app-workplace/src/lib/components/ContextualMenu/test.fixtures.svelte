<script lang="ts">
  import ContextualMenu from "./ContextualMenu.svelte";
  import type { ContextualMenuProps } from "./types.js";

  let props: ContextualMenuProps = $props();
</script>

<div dir="rtl">
  <button type="button">Before menu</button>
  <ContextualMenu {...props} />
  <button type="button">After menu</button>
</div>
