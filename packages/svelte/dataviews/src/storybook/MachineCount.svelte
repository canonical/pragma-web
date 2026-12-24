<script lang="ts">
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import { getDataViews, useDataViewsValue } from "../lib/scope/index.js";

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
