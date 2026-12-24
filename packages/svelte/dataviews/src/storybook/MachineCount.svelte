<script lang="ts">
  import { machineCollection } from "@canonical/dataviews-core/testing";
  // Each from its own module: the scope's barrel also names what is not
  // written yet, which cannot be loaded.
  import getDataViews from "../lib/scope/getDataViews.js";
  import useDataViewsValue from "../lib/scope/useDataViewsValue.svelte.js";

  const dv = getDataViews(machineCollection);
  // Told only when the number of rows moves, not at each new result.
  const shown = useDataViewsValue(() => dv.store.result.state, {
    select: (result) => result.rows.entries.length,
  });
</script>

<p>{shown.current} machines on this page</p>

<!-- @component
A child of an application's own: it reads the enclosing root's scope, and
follows one value of it.
-->
