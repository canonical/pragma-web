<script lang="ts">
  // Two providers over one address, each with an adapter of its own.
  import {
    createDataViewsProvider,
    createLoadedSource,
  } from "@canonical/dataviews-core";
  import { capabilities } from "../../../../src/trial/readMachines.js";
  import { machines } from "../../../../src/types/api/examples/machines.js";
  import useKitNavigation from "../../lib/useKitNavigation.svelte.js";

  let { data } = $props();

  const [first, second] = [0, 1].map(() => {
    // svelte-ignore state_referenced_locally
    const source = createLoadedSource({
      capabilities,
      loaded: data.machines,
    });
    $effect.pre(() => source.accept(data.machines));
    const provider = createDataViewsProvider({
      collection: machines,
      source,
      navigation: useKitNavigation(),
    });
    // The plain line a renderer of one's own is told to write.
    $effect(() => {
      starts += 1;
      return provider.observe();
    });
    return provider;
  });
  let starts = 0;
  const show = () => {
    const read = (provider: typeof first) => {
      const { slice, window } = provider.store.query.state.get();
      return {
        sort: slice.sort.length,
        filter: slice.filter.length,
        page: window.page,
        pending: provider.store.answer.state.get().pendingRequestId !== null,
      };
    };
    return JSON.stringify({ starts, first: read(first), second: read(second) });
  };
</script>

<button
  id="both"
  type="button"
  onclick={() => {
    first.store.query.setSort([{ field: "name", direction: "desc" }]);
    second.store.query.setPredicate({
      field: "name",
      operator: "contains",
      operands: ["1"],
    });
  }}>Both</button
>
<button
  id="next"
  type="button"
  onclick={() => {
    const { window } = first.store.query.state.get();
    first.store.query.navigateWindow({ ...window, page: window.page + 1 });
  }}>Next</button
>
<button
  id="show"
  type="button"
  onclick={(event) => {
    event.currentTarget.dataset.state = show();
  }}>Show</button
>
