<script lang="ts">
  // The cookbook's reset control: a link where addresses can be spelled.
  import { getDataViews, useReset } from "@canonical/dataviews-svelte";
  import { machines } from "./machines.js";

  const dv = getDataViews(machines);
  const filters = useReset(
    () => dv.store,
    () => ({ at: "query" }),
  );
</script>

{#if filters.resettable && filters.href}
  <a
    href={filters.href}
    onclick={(event) => {
      event.preventDefault();
      filters.reset();
    }}>Clear</a
  >
{:else if filters.resettable}
  <button type="button" onclick={filters.reset}>Clear</button>
{/if}
