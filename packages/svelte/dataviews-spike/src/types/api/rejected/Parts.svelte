<script lang="ts">
  import {
    DataTableSettingsMenu,
    DataViewsPagination,
    DataViewsSearch,
    DataViewsTable,
  } from "@canonical/dataviews-svelte";
  import { columns } from "../examples/columns.js";
  import { QueryChip, QueryInput } from "../private.js";
</script>

<!-- Settings are kept under the table's id. -->
<DataViewsTable {columns} label="Machines">
  {#snippet settings()}<DataTableSettingsMenu />{/snippet}
</DataViewsTable>
<!-- A list createColumns did not make. -->
<DataViewsTable columns={[{ id: "name" }]} label="Machines" />
<!-- The name is the label's to give. -->
<DataViewsTable {columns} label="Machines" aria-label="Others" />
<!-- Words come with a provider, or from the root. -->
<DataViewsTable {columns} label="Machines" messages={{}} />
<!-- Pagination sits beside the table. -->
<DataViewsTable {columns} label="Machines">
  {#snippet footer()}<DataViewsPagination />{/snippet}
</DataViewsTable>
<!-- The search's value is the query's. -->
<DataViewsSearch value="x" />
<!-- A remove control without its words. -->
<QueryChip onremove={() => {}}>name</QueryChip>
<!-- A fault without its reason. -->
<QueryChip.Entry label="Value" value="" invalid />
<!-- Loading without its words. -->
<QueryInput label="Query" value="" loading />
