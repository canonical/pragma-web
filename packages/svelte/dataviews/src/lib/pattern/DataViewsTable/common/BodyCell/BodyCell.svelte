<script lang="ts">
  import {
    type RowChannels,
    readApplicability,
    spellFieldValue,
  } from "@canonical/dataviews-core/bindings";
  import type { DisplayFieldCellProps } from "../../../../columns/types.js";
  import { NotApplicable } from "../../../../common/NotApplicable/index.js";
  import { readChannel } from "../../../../reactivity/index.js";
  import tableContext from "../tableContext.js";
  import type { HeadedColumn } from "../types.js";

  const {
    id,
    channels,
    column,
  }: {
    /** Set on the cell that heads its row, which the row is named by. */
    id?: string | undefined;
    channels: RowChannels<object>;
    column: HeadedColumn;
  } = $props();

  const { scope, readContent } = tableContext[0]();
  const cell = $derived(readContent(column.id)?.cell);

  /** The channel of the column's field; a column over no field has none. */
  const readField = () => {
    if (column.field === undefined) return undefined;
    const channel = channels.fields[column.field];
    if (channel === undefined) {
      // The row scopes observe every field shown, so a cell without its
      // channel is drawn against another list of fields.
      throw new Error(`no channel observes the field "${column.field}"`);
    }
    return channel;
  };
  const applicability = $derived(
    column.field === undefined
      ? "applies"
      : readApplicability(
          scope.provider,
          column.field,
          readChannel(channels.record),
        ),
  );
  // A value the source wrote where the field does not apply is not shown.
  const value = $derived.by(() => {
    const channel = readField();
    return channel === undefined || applicability !== "applies"
      ? undefined
      : readChannel(channel);
  });

  // Getters, so a cell that reads only its value never hears of the record,
  // and selecting one row draws one cell again.
  const cellProps: DisplayFieldCellProps<unknown, object> = {
    get value() {
      return value;
    },
    get record() {
      return readChannel(channels.record);
    },
    get applicability() {
      return applicability;
    },
    get selected() {
      return readChannel(channels.selected);
    },
    get rowId() {
      return channels.id;
    },
    get columnId() {
      return column.id;
    },
  };
</script>

{#snippet content()}{#if cell}{@render cell(cellProps)}{:else if applicability !== "applies"}<NotApplicable label={scope.messages.cellNotApplicable} />{:else if column.field !== undefined}{spellFieldValue(column.field, value, scope.names)}{/if}{/snippet}

{#if column.rowHeader === true}<th {id} scope="row" class="ds data-table-body-cell row-header">{@render content()}</th>{:else}<td {id} class="ds data-table-body-cell">{@render content()}</td>{/if}

<!-- @component
One cell of a row: its field's text, a dash where the field does not apply to
the record's type, or what the application draws for its column.

@implements ds:apps.subcomponent.data_table-body_cell
-->
