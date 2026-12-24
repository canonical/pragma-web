<script lang="ts">
  import {
    type RowChannels,
    readApplicability,
    readRowName,
    spellFieldValue,
  } from "@canonical/dataviews-core/bindings";
  import { CheckboxInput } from "@canonical/svelte-ds-global-form";
  import type { DataTableColumn } from "../../../../columns/types.js";
  import { readChannel } from "../../../../reactivity/index.js";
  import { FieldValue } from "../FieldValue/index.js";
  import type { CardsReach, RowLabeller } from "../types.js";

  const {
    channels,
    title,
    details,
    selectable,
    getRowLabel,
    readHeading,
    reach,
  }: {
    channels: RowChannels<object>;
    /** The column that heads the card and names it. */
    title: DataTableColumn;
    /** The columns listed beneath the title, in order. */
    details: readonly DataTableColumn[];
    selectable: boolean;
    getRowLabel: RowLabeller | undefined;
    /** A column's heading: its own, or its field's label. */
    readHeading: (column: DataTableColumn) => string;
    reach: CardsReach;
  } = $props();

  const titleId = $props.id();
  const { scope, readContent } = $derived(reach);

  /** The title's text, where its field applies to the record. */
  const readTitleText = (): string | null => {
    const { field } = title;
    if (field === undefined) return null;
    const channel = channels.fields[field];
    if (channel === undefined) {
      // The row scopes observe every field the cards show, the title's too.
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
  // Named as the core names a row: by the application, else by the title's
  // text, which the card then points at rather than repeats, else by the
  // record's identity.
  const named = $derived(
    readRowName({
      id: channels.id,
      label:
        getRowLabel === undefined
          ? null
          : // The labeller takes the collection's own records, which are these.
            getRowLabel(readChannel(channels.record) as never, channels.id),
      header: readTitleText(),
      drawsHeader: readContent(title.id)?.cell !== undefined,
    }),
  );
</script>

<div class="ds card data-card" role="listitem" aria-labelledby={named.fromHeader ? titleId : undefined} aria-label={named.fromHeader ? undefined : named.name}>
  <div class="ds card-header header">{#if selectable}<CheckboxInput bind:checked={() => readChannel(channels.selected), () => scope.provider.store.selection.toggle(channels.id)} disabled={!scope.scripted} aria-label={scope.messages.selectRow(named.name)} />{/if}<span id={titleId} class="title"><FieldValue {channels} column={title} {reach} /></span></div>
  {#if details.length > 0}<div class="ds card-content content"><dl class="fields">{#each details as column (column.id)}<div class="field"><dt>{readHeading(column)}</dt><dd><FieldValue {channels} {column} {reach} /></dd></div>{/each}</dl></div>{/if}
</div>

<!-- @component
One record as a card, an item of the cards' list: its title heads it and
names it, beside the record's checkbox, and the other columns are listed
beneath, each under its heading. It draws the classes of the design system's
card.

@experimental Private to the prototype cards, and may change with them.
-->
