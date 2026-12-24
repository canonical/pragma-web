<script lang="ts">
  import {
    type RowChannels,
    readApplicability,
    readRowName,
    spellFieldValue,
  } from "@canonical/dataviews-core/bindings";
  import { readChannel } from "../../../../reactivity/index.js";
  import { BodyCell } from "../BodyCell/index.js";
  import { SelectionCell } from "../SelectionCell/index.js";
  import tableContext from "../tableContext.js";
  import type { HeadedColumn, RowLabeller } from "../types.js";

  const {
    channels,
    columns,
    selectable,
    getRowLabel,
  }: {
    channels: RowChannels<object>;
    /** The columns shown, in order. */
    columns: readonly HeadedColumn[];
    selectable: boolean;
    getRowLabel: RowLabeller | undefined;
  } = $props();

  const headerId = $props.id();
  const { scope, readContent } = tableContext[0]();
  const selected = $derived(readChannel(channels.selected));
  const header = $derived(columns.find((column) => column.rowHeader === true));

  /** The row header's text, where its field applies to the record. */
  const readHeaderText = (): string | null => {
    const field = header?.field;
    if (field === undefined) return null;
    const channel = channels.fields[field];
    if (channel === undefined) {
      // The row scopes observe every field the columns show, the header's too.
      throw new Error(`no channel observes the field "${field}"`);
    }
    return readApplicability(
      scope.provider,
      field,
      readChannel(channels.record),
    ) === "applies"
      ? spellFieldValue(field, readChannel(channel), scope.names)
      : null;
  };
  const named = $derived(
    readRowName({
      id: channels.id,
      label:
        getRowLabel === undefined
          ? null
          : // The labeller takes the collection's own records, which are these.
            getRowLabel(readChannel(channels.record) as never, channels.id),
      header: readHeaderText(),
      drawsHeader:
        header !== undefined && readContent(header.id)?.cell !== undefined,
    }),
  );
</script>

<tr class="ds data-table-row" aria-selected={selectable && scope.scripted ? selected : undefined} aria-labelledby={named.fromHeader ? headerId : undefined} aria-label={header === undefined || named.fromHeader ? undefined : named.name}>{#if selectable}<SelectionCell rowId={channels.id} {selected} name={named.name} />{/if}{#each columns as column (column.id)}<BodyCell id={column === header ? headerId : undefined} {channels} {column} />{/each}</tr>

<!-- @component
One data row on the table's shared tracks, drawn again only for its own
record, its own selection or other columns.

@implements ds:apps.subcomponent.data_table-row
-->
