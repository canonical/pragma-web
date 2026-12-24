/** The sample of a child that counts the rows shown, as an application writes one. */
const machineCountCode = `<!-- MachineCount.svelte -->
<script lang="ts">
  import { getDataViews, useDataViewsValue } from "@canonical/dataviews-svelte";
  import { machineCollection } from "./machines.js";

  const dv = getDataViews(machineCollection);
  // Told only when the number of rows moves, not at each new result.
  const shown = useDataViewsValue(() => dv.store.result.state, {
    select: (result) => result.rows.entries.length,
  });
</script>

<p>{shown.current} machines on this page</p>`;

export default machineCountCode;
