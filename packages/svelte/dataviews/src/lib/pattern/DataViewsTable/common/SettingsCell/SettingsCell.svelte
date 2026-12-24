<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import settingsMenuContext from "../../../../subcomponent/DataTableSettingsMenu/settingsMenuContext.js";
  import type { SettingsMenuContext } from "../../../../subcomponent/DataTableSettingsMenu/types.js";
  import tableContext from "../tableContext.js";

  const {
    settings,
    arrangement,
    reserve,
  }: {
    /** What the application draws in the cell. */
    settings: Snippet;
    /** The table's columns as they are arranged, for the menu drawn here. */
    arrangement: SettingsMenuContext["arrangement"];
    /** Measures the cell, whose width no column may take. */
    reserve: Attachment<HTMLTableCellElement>;
  } = $props();

  const { scope, readContent } = tableContext[0]();
  // The props are read where the menu uses them, so another machine, which
  // another provider brings, is followed.
  settingsMenuContext[1]({
    scope,
    get arrangement() {
      return arrangement;
    },
    readHeader: (columnId) => readContent(columnId)?.header,
  });
</script>

<th scope="col" data-control="settings" class="ds data-table-settings-cell" {@attach reserve}>{@render settings()}</th>

<!-- @component
The header's settings cell, ending the header row: it draws the settings as
given, and puts the table's columns in their reach.

@implements ds:apps.subcomponent.data_table-settings_cell
-->
