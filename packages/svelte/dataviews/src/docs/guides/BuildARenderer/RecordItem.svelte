<script lang="ts" generics="TRow extends object">
  import type {
    DataViewsMessages,
    SelectionGroup,
  } from "@canonical/dataviews-core";
  import type { RowChannels } from "@canonical/dataviews-core/bindings";
  import type { SvelteHTMLElements } from "svelte/elements";
  import { useDataViewsValue } from "../../../lib/scope/index.js";

  type OwnProps = {
    /** The row's channels, from the list's row scopes. */
    channels: RowChannels<TRow>;
    /** The store's selection, which the checkbox toggles. */
    selection: SelectionGroup;
    /** The text the record is listed as, and its checkbox named by. */
    nameRecord: (record: TRow) => string;
    /** Draws the record's checkbox. */
    selectable: boolean;
    /** The words the checkbox is named in. */
    messages: DataViewsMessages;
  };

  const {
    channels,
    selection,
    nameRecord,
    selectable,
    messages,
    ...rest
  }: OwnProps & Omit<SvelteHTMLElements["li"], keyof OwnProps | "children"> =
    $props();

  // Each item reads its own row: a change to one record, or to whether it is
  // selected, updates that item alone.
  const record = useDataViewsValue(() => channels.record);
  const selected = useDataViewsValue(() => channels.selected);
  const name = $derived(nameRecord(record.current));
</script>

<li {...rest}>
  {#if selectable}
    <input
      type="checkbox"
      aria-label={messages.selectRow(name)}
      bind:checked={() => selected.current, () => selection.toggle(channels.id)}
    />
  {/if}
  {name}
</li>

<!-- @component
One record of the list, with its checkbox when the list is selectable.

@implements ds:apps.subcomponent.record_list-record_item
-->
