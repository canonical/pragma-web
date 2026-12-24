<script lang="ts">
  import { Button } from "../../lib/common/Button/index.js";
  import { FilterButton } from "../../lib/component/FilterButton/index.js";
  import { TOP_ROW } from "./constants.js";

  let open = $state(false);
</script>

<div style={TOP_ROW}><FilterButton label="Status" bind:open>Options</FilterButton><Button type="button" importance="secondary" onclick={() => { open = true; }}>Open the status filter</Button></div>

<!-- @component
A filter button whose host opens its panel from outside, by binding `open`.
-->
