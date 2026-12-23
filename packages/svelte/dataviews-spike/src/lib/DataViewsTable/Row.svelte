<script lang="ts">
  import {
    type RowChannels,
    readProviderHost,
    readRowName,
    spellFieldValue,
  } from "@canonical/dataviews-core/bindings";
  import type { Snippet } from "svelte";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import BodyCell from "./BodyCell.svelte";
  import type { GetRowLabel, HeadedColumn } from "./types.js";

  let {
    channels,
    columns,
    selectable,
    getRowLabel,
    readCell,
  }: {
    channels: RowChannels;
    columns: readonly HeadedColumn[];
    selectable: boolean;
    getRowLabel: GetRowLabel | undefined;
    readCell: (columnId: string) => Snippet<[unknown]> | undefined;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const selected = $derived(readChannel(channels.selected));
  const heading = $derived(columns.find(({ rowHeader }) => rowHeader));
  const readHeader = (field: string): string | null =>
    readProviderHost(root.provider).readApplicability(
      field,
      readChannel(channels.record),
    ) === "applies" && channels.fields[field] !== undefined
      ? spellFieldValue(field, readChannel(channels.fields[field]), root.names)
      : null;
  const named = $derived(
    readRowName({
      id: channels.id,
      label: getRowLabel?.(readChannel(channels.record), channels.id) ?? null,
      header: heading?.field === undefined ? null : readHeader(heading.field),
      drawsHeader: heading !== undefined && readCell(heading.id) !== undefined,
    }),
  );
</script>

<tr
  class="ds data-table-row"
  aria-selected={selectable && root.hydrated ? selected : undefined}
  aria-labelledby={named.fromHeader ? uid : undefined}
  aria-label={heading && !named.fromHeader ? named.name : undefined}
>
  {#if selectable}
    <td class="ds data-table-selection-cell">
      <input
        type="checkbox"
        bind:checked={
          () => selected,
          () => root.provider.store.selection.toggle(channels.id)
        }
        disabled={!root.hydrated}
        aria-label={root.messages.selectRow(named.name)}
      />
    </td>
  {/if}
  {#each columns as column (column.id)}
    <BodyCell
      id={column === heading ? uid : undefined}
      {channels}
      {column}
      cell={readCell(column.id)}
    />
  {/each}
</tr>
