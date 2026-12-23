<script lang="ts">
  import {
    assertInvariant,
    type RowChannels,
    readProviderHost,
    spellFieldValue,
  } from "@canonical/dataviews-core/bindings";
  import type { Snippet } from "svelte";
  import type { DisplayFieldCellProps } from "../../types/api/columns.js";
  import NotApplicable from "../common/NotApplicable.svelte";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import type { HeadedColumn } from "./types.js";

  let {
    id,
    channels,
    column,
    cell,
  }: {
    id: string | undefined;
    channels: RowChannels;
    column: HeadedColumn;
    cell: Snippet<[DisplayFieldCellProps]> | undefined;
  } = $props();

  const root = getRoot();
  const applies = $derived(
    column.field === undefined ||
      readProviderHost(root.provider).readApplicability(
        column.field,
        readChannel(channels.record),
      ) === "applies",
  );
  const value = $derived(
    column.field !== undefined && applies
      ? readChannel(
          assertInvariant(
            channels.fields[column.field],
            "a channel for every column's field",
          ),
        )
      : undefined,
  );
  // Getters, so a snippet that reads only the value never hears the record.
  const cellProps: DisplayFieldCellProps = {
    get value() {
      return value;
    },
    get record() {
      return readChannel(channels.record);
    },
    get applicability() {
      return applies ? "applies" : "not-applicable";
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

<svelte:element
  this={column.rowHeader ? "th" : "td"}
  {id}
  scope={column.rowHeader ? "row" : undefined}
  class={["ds data-table-body-cell", { "row-header": column.rowHeader }]}
  >{#if cell}{@render cell(cellProps)}{:else if !applies}<NotApplicable
    />{:else if column.field !== undefined}{spellFieldValue(
      column.field,
      value,
      root.names,
    )}{/if}</svelte:element
>
