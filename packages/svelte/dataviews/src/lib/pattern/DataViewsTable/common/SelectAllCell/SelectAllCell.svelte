<script lang="ts">
  import type { ReadonlyChannel } from "@canonical/dataviews-core";
  import { readPageSelection } from "@canonical/dataviews-core/bindings";
  import { CheckboxInput } from "@canonical/svelte-ds-global-form";
  import type { Attachment } from "svelte/attachments";
  import { readChannel } from "../../../../reactivity/index.js";
  import tableContext from "../tableContext.js";

  const {
    ids,
    reserve,
  }: {
    /** The identities of the rows displayed. */
    ids: ReadonlyChannel<readonly string[]>;
    /** Measures the cell, whose width no column may take. */
    reserve: Attachment<HTMLTableCellElement>;
  } = $props();

  const { scope } = tableContext[0]();
  const { selection } = $derived(scope.provider.store);
  /** How much of the page is selected, read again as either moves. */
  const readPage = () => {
    readChannel(selection.state);
    return readPageSelection(selection, readChannel(ids));
  };
  const page = $derived(readPage());

  /** Shows a page of which some rows are selected and not all. */
  const markMixed = (input: HTMLInputElement): void => {
    input.indeterminate = page.mixed;
  };
</script>

<th scope="col" class="ds data-table-select-all-cell" {@attach reserve}><CheckboxInput bind:checked={() => page.checked, () => readPage().toggle()} disabled={!scope.scripted} aria-label={scope.messages.selectAllRows({ noun: scope.names.noun })} {@attach markMixed} /></th>

<!-- @component
The select-all checkbox. Its scope is the displayed rows, which its name
says: it adds and removes exactly those identities and leaves a selection
made elsewhere in the collection alone.

@implements ds:apps.subcomponent.data_table-select_all_cell
-->
