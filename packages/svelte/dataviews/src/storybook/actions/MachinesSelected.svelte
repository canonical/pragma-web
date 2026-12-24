<script lang="ts">
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import getDataViews from "../../lib/scope/getDataViews.js";

  const dv = getDataViews(machineCollection);
  const count = $derived(dv.selection.ids.size);
</script>

<span role="status" class="indicator">{count} {count === 1 ? "machine" : "machines"} selected</span>

<!-- @component
A count that names what is selected, following the selection.
-->
