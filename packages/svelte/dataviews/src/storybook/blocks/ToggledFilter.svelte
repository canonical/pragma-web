<script lang="ts">
  import { FilterButton } from "../../lib/component/FilterButton/index.js";
  import { TOP_ROW } from "./constants.js";

  let heard = $state("closed");
</script>

<div style={TOP_ROW}><FilterButton label="Status" ontoggle={(event) => { heard = event.newState; }}>Options</FilterButton><output>{heard}</output></div>

<!-- @component
A filter button whose host hears its panel open and close, and says which.
-->
