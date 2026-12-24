<script lang="ts">
  import { Button } from "../../lib/common/Button/index.js";
  import { FilterButton } from "../../lib/component/FilterButton/index.js";
  import { COUNTED_STATUSES } from "./constants.js";
</script>

<FilterButton label="Status" applied={1} appliedLabel="1 applied"><form method="get" style="display: grid; gap: var(--dimension-100)">{#each COUNTED_STATUSES as { value } (value)}<label style="display: flex; align-items: center; gap: var(--dimension-100); min-block-size: var(--dimension-300)"><input type="checkbox" name="status" {value} checked={value === "ready"} />{value}</label>{/each}<Button type="submit" importance="secondary">Apply</Button></form></FilterButton>

<!-- @component
A filter button whose panel holds a GET form with a submit button, as a host
that can spell addresses draws it before scripts run.
-->
