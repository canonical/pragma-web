<script lang="ts">
  import { DropdownButton } from "../../index.js";

  let value = $state("name");
</script>

<button type="button">Before</button>
<DropdownButton
  aria-label="Sort by"
  groups={[
    [{ value: "name", label: "Name" }],
    [{ value: "tenure", label: "Tenure" }],
  ]}
  bind:value
/>
<button type="button">After</button>
<output aria-label="Selected field">{value}</output>