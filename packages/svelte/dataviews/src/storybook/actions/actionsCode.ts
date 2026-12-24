/** The sample of an action over the selection, as an application writes one. */
export const selectionActionCode = `<!-- SelectionAction.svelte -->
<script lang="ts">
  import { getDataViews } from "@canonical/dataviews-svelte";
  import { machineCollection } from "./machines.js";

  const { action, children } = $props();
  const dv = getDataViews(machineCollection);
</script>

<button type="button" onclick={() => void dv.runAction?.({ action })}>
  {@render children()}
</button>`;

/** The sample of a count that names what is selected. */
export const machinesSelectedCode = `<!-- MachinesSelected.svelte -->
<script lang="ts">
  import { getDataViews } from "@canonical/dataviews-svelte";
  import { machineCollection } from "./machines.js";

  const dv = getDataViews(machineCollection);
  const count = $derived(dv.selection.ids.size);
</script>

<span role="status" class="indicator">
  {count} {count === 1 ? "machine" : "machines"} selected
</span>`;
