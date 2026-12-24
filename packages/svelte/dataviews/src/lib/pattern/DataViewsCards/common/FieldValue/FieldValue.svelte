<script lang="ts">
  import {
    type RowChannels,
    readApplicability,
    spellFieldValue,
  } from "@canonical/dataviews-core/bindings";
  import type {
    DataTableColumn,
    DisplayFieldCellProps,
  } from "../../../../columns/types.js";
  import { NotApplicable } from "../../../../common/NotApplicable/index.js";
  import { readChannel } from "../../../../reactivity/index.js";
  import type { CardsReach } from "../types.js";

  const {
    channels,
    column,
    reach,
  }: {
    channels: RowChannels<object>;
    column: DataTableColumn;
    reach: CardsReach;
  } = $props();

  const { scope, readContent } = $derived(reach);
  const cell = $derived(readContent(column.id)?.cell);

  /** The channel of the column's field; a column over no field has none. */
  const readField = () => {
    if (column.field === undefined) return undefined;
    const channel = channels.fields[column.field];
    if (channel === undefined) {
      // The row scopes observe every field shown, so a value without its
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
  // and selecting one card draws one value again.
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

{#if cell}{@render cell(cellProps)}{:else if applicability !== "applies"}<NotApplicable label={scope.messages.cellNotApplicable} />{:else if column.field !== undefined}{spellFieldValue(column.field, value, scope.names)}{/if}

<!-- @component
One column's value on a card, drawn as a table's cell draws it: what the
application draws for the column, a dash where the field does not apply to
the record's type, or the field's text.

@experimental Private to the prototype cards, and may change with them.
-->
