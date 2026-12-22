<script lang="ts">
  import useDataViewsValue from "../lib/reactivity/useDataViewsValue.svelte.js";
  import { machines } from "../types/api/examples/machines.js";
  import getDataViews from "./getDataViews.js";

  let { runs }: { runs: Record<string, number> } = $props();
  const dv = getDataViews(machines);
  const { query: frozen } = dv;
  const { query: live, selection } = $derived(dv);

  const count = (name: string): void => {
    runs[name] = (runs[name] ?? 0) + 1;
  };
  const filters = $derived(dv.query.slice.filter.length);
  const selected = useDataViewsValue(() => dv.store.query.state, {
    select: (query) => query.slice.filter.length,
  });
  // Each counts how often its reader runs again: the measure of the test.
  $effect(() => {
    dv.query.slice.filter.length;
    count("getter");
  });
  // The same, through a derived.
  $effect(() => {
    filters;
    count("derived");
  });
  // The same, through the reader of one channel.
  $effect(() => {
    selected.current;
    count("useDataViewsValue");
  });
</script>

<input aria-label="Name" bind:value={dv.filters.name.contains.input} />
<p data-frozen>{frozen.window.page}</p>
<p data-live>{live.window.page} {selection.ids.size}</p>
<p data-feedback>{dv.filters.name.contains.feedback.status}</p>
