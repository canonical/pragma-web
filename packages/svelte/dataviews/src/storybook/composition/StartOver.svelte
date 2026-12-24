<script lang="ts" generics="TRow extends object">
  import type { DataViewsStore } from "@canonical/dataviews-core";
  import { useReset } from "../../lib/scope/index.js";

  const {
    store,
  }: {
    /** The store the control puts back where its provider started. */
    store: DataViewsStore<TRow>;
  } = $props();

  const all = useReset(() => store);

  // False on a server and in the first drawing, which must match it.
  let isScripted = $state(false);
  // Runs once, after the first drawing, and never on a server.
  $effect(() => {
    isScripted = true;
  });
</script>

{#if !isScripted && all.resettable && all.href !== null}
  <a href={all.href}>Start over</a>
{:else}
  <button
    type="button"
    disabled={!isScripted}
    aria-disabled={!all.resettable}
    onclick={() => {
      if (all.resettable) all.reset();
    }}
  >
    Start over
  </button>
{/if}

<!-- @component
A control an application writes over `useReset`: it puts back the state the
provider was built with, as a link before scripts run where an address can
spell one, and stays in its place, saying it has nothing to do, once nothing
differs.
-->
