<script lang="ts">
  // What a cell's snippet refuses. Each refusal stands beside the nearest
  // content that is accepted.
  import { columns } from "./columns.js";
</script>

<columns.Content column="status">
  {#snippet cell({ value, record })}
    {value.toUpperCase()}
    {
      // @ts-expect-error: a status is one of three words, not a number
      value.toFixed(0)
    }
    {record.name}
    {
      // @ts-expect-error: a machine has no owner
      record.owner
    }
  {/snippet}
</columns.Content>
<columns.Content column="spec.cores">
  {#snippet cell({ value })}{value.toFixed(0)}{/snippet}
</columns.Content>
<columns.Content column="status-again">
  {#snippet header({ text })}{text}{/snippet}
</columns.Content>
<columns.Content
  // @ts-expect-error: no column goes by this id
  column="sttaus"
/>
<columns.Content column="act">
  {#snippet cell({ value, record })}
    {record.id}
    {
      // @ts-expect-error: a column over no field hands its cell no value
      value.length
    }
  {/snippet}
</columns.Content>
