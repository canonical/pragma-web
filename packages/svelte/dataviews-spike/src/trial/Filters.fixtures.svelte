<script lang="ts">
  import { machines } from "../types/api/examples/machines.js";
  import getDataViews from "./getDataViews.js";

  const dv = getDataViews(machines);
</script>

<input
  aria-label="Cores"
  type="number"
  bind:value={dv.filters["spec.cores"].gte.input}
/>
<select
  aria-label="Status"
  multiple
  bind:value={dv.filters.status.isAny.choices}
>
  <option>running</option><option>failed</option><option>pending</option>
</select>
{#each ["running", "failed", "pending"] as const as status (status)}
  <input
    type="checkbox"
    value={status}
    bind:group={dv.filters.status.isNone.choices}
  />
{/each}
<output>{dv.filters["spec.cores"].gte.feedback.status}</output>
