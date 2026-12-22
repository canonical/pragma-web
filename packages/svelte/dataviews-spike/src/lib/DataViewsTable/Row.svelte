<script lang="ts" generics="TRow extends object">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import type { RowChannels } from "@canonical/dataviews-core/bindings";
  import { readProviderHost } from "@canonical/dataviews-core/bindings";
  import { CheckboxInput } from "@canonical/svelte-ds-global-form";
  import type { Snippet } from "svelte";
  import type { CellProps, DataTableColumn } from "../columns/types.js";
  import { getDataViewsRoot } from "../DataViews/context.js";
  import useDataViewsValue from "../reactivity/useDataViewsValue.svelte.js";
  import BodyCell from "./BodyCell.svelte";

  let {
    provider,
    channels,
    columns,
    selectable,
    getRowLabel,
    readCell,
  }: {
    provider: DataViewsProvider;
    channels: RowChannels<TRow>;
    columns: readonly DataTableColumn<TRow>[];
    selectable: boolean;
    getRowLabel: (row: TRow, rowId: string) => string;
    readCell: (
      column: DataTableColumn<TRow>,
    ) => Snippet<[CellProps<unknown, TRow>]> | undefined;
  } = $props();

  const root = getDataViewsRoot("DataViewsTable");
  const selected = useDataViewsValue(() => channels.selected);
  const record = useDataViewsValue(() => channels.record);
  const readApplicability = $derived(
    readProviderHost(provider).readApplicability as unknown as (
      field: string,
      row: TRow,
    ) => "applies" | "not-applicable",
  );
</script>

<tr
  class="ds data-table-row"
  aria-selected={selectable && root.hydrated ? selected.current : undefined}
>
  {#if selectable}
    <td class="ds data-table-selection-cell">
      <CheckboxInput
        bind:checked={
          () => selected.current, () => provider.selection.toggle(channels.id)
        }
        disabled={!root.hydrated}
        aria-label={root.messages.selectRow(
          getRowLabel(record.current, channels.id),
        )}
      />
    </td>
  {/if}
  {#each columns as column (column.id)}
    <BodyCell {channels} {column} cell={readCell(column)} {readApplicability} />
  {/each}
</tr>
