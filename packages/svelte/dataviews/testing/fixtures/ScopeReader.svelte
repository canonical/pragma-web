<script lang="ts">
  import type { machineCollection } from "@canonical/dataviews-core/testing";
  import getDataViews from "../../src/lib/scope/getDataViews.js";
  import useDataViewsValue from "../../src/lib/scope/useDataViewsValue.svelte.js";

  const {
    collection,
    onread,
  }: {
    collection: unknown;
    onread: (page: number) => void;
  } = $props();

  // svelte-ignore state_referenced_locally
  const dv = getDataViews(collection as typeof machineCollection);
  // Told of the page alone: a search moves the query, and not this value.
  const page = useDataViewsValue(() => dv.store.query.state, {
    select: (query) => query.window.page,
  });

  // Reports the page each time this reader is told of one, so a test can
  // count them: it runs again only when what `select` reads has changed.
  $effect(() => {
    onread(page.current);
  });
</script>

<output>{dv.query.window.page}</output>

<!-- @component
Reads the enclosing root as an application's own child does.
-->
