<script lang="ts">
  import type { DataViewsStore } from "@canonical/dataviews-core";
  import { useScripted } from "../../lib/reactivity/index.js";
  import useReset from "../../lib/scope/useReset.svelte.js";

  const {
    store,
  }: {
    /** The store the control puts back where its provider started. */
    store: DataViewsStore<object>;
  } = $props();

  const all = useReset(() => store);
  // False on a server and in the first drawing, which must match it.
  const scope = useScripted();
</script>

{#if !scope.scripted && all.resettable && all.href !== null}<a href={all.href}>Start over</a>{:else}<button type="button" disabled={!scope.scripted} aria-disabled={!all.resettable} onclick={() => { if (all.resettable) all.reset(); }}>Start over</button>{/if}

<!-- @component
A control an application writes over `useReset`: it puts back the state the
provider was built with, as a link before scripts run where an address can
spell one, and stays in its place, saying it has nothing to do, once nothing
differs.
-->
