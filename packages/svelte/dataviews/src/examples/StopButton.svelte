<script lang="ts">
  import { getDataViews, useDataViewsValue } from "@canonical/dataviews-svelte";
  import { machines } from "./machines.js";

  const dv = getDataViews(machines);
  // Named parts stay live through $derived.
  const { selection, status } = $derived(dv);
  // One row, told only of its own change.
  const isFirstHeld = useDataViewsValue(() => dv.store.selection.state, {
    select: ({ ids }) => ids.has("m-0"),
  });
</script>

<button type="button" disabled={selection.ids.size === 0}>
  Stop {selection.ids.size}
</button>
<label>
  Host <input bind:value={dv.filters.name.contains.input} />
</label>
<!-- A second condition on the field applies too, so it is shown. -->
{#each dv.filters.name.contains.others as other (other.nth)}
  <span>and {other.operands.join(", ")}</span>
{/each}
<button type="button" onclick={() => dv.store.query.setSearch("node")}>
  Nodes
</button>
{#if isFirstHeld.current}The first is held.{/if}
{#if status}{status.status}{/if}
