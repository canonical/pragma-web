<script lang="ts">
  import { createColumns, getDataViews } from "@canonical/dataviews-svelte";
  import { columns } from "../examples/columns.js";
  import { machines } from "../examples/machines.js";

  createColumns({
    collection: machines,
    // No such field, then no such option.
    columns: [{ field: "nmae" }, { field: "name", sortabel: true }],
  });
  createColumns({
    collection: machines,
    columns: [{ field: "name", sortabel: true }],
  });
  const dv = getDataViews(machines);
  // The query is read here and moved by its commands.
  dv.query.slice.search = "x";
  // A text field has no such operator.
  dv.filters.name.gte.input = "1";
  // Options are chosen, not typed; and this is none of them.
  dv.filters.status.isAny.input = "failed";
  dv.filters.status.isAny.choices = ["broken"];
</script>

<!-- No such column. -->
<columns.Content column="sttaus" />
<columns.Content column="status">
  <!-- A status is no number, and a machine has no owner. -->
  {#snippet cell({ value, record })}{value.toFixed(0)}{record.owner}{/snippet}
</columns.Content>
<!-- An extra column has no value. -->
<columns.Content column="act">
  {#snippet cell({ value })}{value.length}{/snippet}
</columns.Content>
