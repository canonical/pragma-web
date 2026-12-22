<script lang="ts" generics="TRow extends object">
  import type {
    ProviderHost,
    RowChannels,
  } from "@canonical/dataviews-core/bindings";
  import { assertInvariant } from "@canonical/dataviews-core/bindings";
  import type { Snippet } from "svelte";
  import type { CellProps, DataTableColumn } from "../columns/types.js";
  import useDataViewsValue from "../reactivity/useDataViewsValue.svelte.js";

  let {
    channels,
    column,
    cell,
    readApplicability,
  }: {
    channels: RowChannels<TRow>;
    column: DataTableColumn<TRow>;
    cell: Snippet<[CellProps<unknown, TRow>]> | undefined;
    readApplicability: (
      field: string,
      row: TRow,
    ) => ReturnType<ProviderHost["readApplicability"]>;
  } = $props();

  const value = useDataViewsValue(() =>
    assertInvariant(
      channels.fields[column.field],
      "a channel for every column's field",
    ),
  );
  const record = useDataViewsValue(() => channels.record);
  const applicability = $derived(
    readApplicability(column.field, record.current),
  );
  // Accessors, so a snippet that reads only the value never hears the record.
  const cellProps: CellProps<unknown, TRow> = {
    get value() {
      return applicability === "applies" ? value.current : undefined;
    },
    get record() {
      return record.current;
    },
    get applicability() {
      return applicability;
    },
    get rowId() {
      return channels.id;
    },
    get columnId() {
      return column.id;
    },
  };
  const text = $derived.by(() => {
    const shown = cellProps.value;
    return ["string", "number", "bigint", "boolean"].includes(typeof shown)
      ? String(shown)
      : "";
  });
</script>

<td class="ds data-table-body-cell"
  >{#if cell}{@render cell(cellProps)}{:else if applicability === "applies"}{text}{:else}—{/if}</td
>
