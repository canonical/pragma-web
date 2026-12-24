<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";

  const {
    settings,
    reserve,
  }: {
    /** What the application draws in the cell. */
    settings: Snippet;
    /** Measures the cell, whose width no column may take. */
    reserve: Attachment<HTMLTableCellElement>;
  } = $props();
</script>

<th scope="col" data-control="settings" class="ds data-table-settings-cell" {@attach reserve}>{@render settings()}</th>

<!-- @component
The header's settings cell, ending the header row: it draws the settings as
given.

@implements ds:apps.subcomponent.data_table-settings_cell
-->
