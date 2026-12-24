<script lang="ts">
  import { CheckboxInput } from "@canonical/svelte-ds-global-form";
  import tableContext from "../tableContext.js";

  const {
    rowId,
    selected,
    name,
  }: {
    rowId: string;
    selected: boolean;
    /** The row's name, which names its checkbox too. */
    name: string;
  } = $props();

  const { scope } = tableContext[0]();
</script>

<td class="ds data-table-selection-cell"><CheckboxInput bind:checked={() => selected, () => scope.provider.store.selection.toggle(rowId)} disabled={!scope.scripted} aria-label={scope.messages.selectRow(name)} /></td>

<!-- @component
One row's selection checkbox, backed by the provider's selection and named
after the record rather than its position.

@implements ds:apps.subcomponent.data_table-selection_cell
-->
