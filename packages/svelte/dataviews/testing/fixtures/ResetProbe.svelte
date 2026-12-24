<script lang="ts">
  import useReset from "../../src/lib/scope/useReset.svelte.js";
  import type { FixtureProvider } from "./types.js";

  const { provider }: { provider: FixtureProvider } = $props();

  const clear = useReset(
    () => provider.store,
    () => ({ at: "query" }),
  );
</script>

{#if clear.resettable}<a href={clear.href} onclick={(event) => { event.preventDefault(); clear.reset(); }}>Clear</a>{/if}

<!-- @component
A reset of the query as an application might draw one: a link, shown only
while it would change something.
-->
