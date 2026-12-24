<script lang="ts">
  import type { QueryBarSheetState } from "@canonical/dataviews-core/bindings";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/common/StepListbox/styles.css";

  const {
    list,
    onchoose,
    "aria-describedby": describedBy,
  }: {
    /** The step, which lists its options and names the list. */
    list: Extract<QueryBarSheetState["walk"], { readonly kind: "list" }>;
    /** Called with an option's id as it is pressed. */
    onchoose: (optionId: string) => void;
    /** The ids of what describes the list while it has options. */
    "aria-describedby"?: string | undefined;
  } = $props();

  const baseId = $props.id();
  const emptyId = `${baseId}-empty`;
  const { multiple, options, emptyText, tabStop } = $derived(list);
</script>

<!-- The walk around it hears the keys. Several: every option says whether it is chosen. One: only the option chosen says so. -->
<div role="listbox" aria-label={list.label} aria-multiselectable={multiple ? true : undefined} aria-busy={list.loading ? true : undefined} aria-describedby={emptyText === null ? describedBy : emptyId} data-control={list.id} tabindex={tabStop === list.id ? 0 : undefined} class="ds data-views-query-bar-step-listbox">{#each options as { id, label, hint, name, selected }, index (id)}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div id="{baseId}-{index}" role="option" class="option" data-control={id} tabindex={id === tabStop ? 0 : -1} aria-label={name} aria-selected={multiple ? selected : selected ? true : undefined} onclick={() => onchoose(id)}>{#if multiple}<span class="mark" aria-hidden="true"></span>{/if}<span class="label">{label}</span>{#if hint !== null}<span class="hint">{hint}</span>{/if}</div>{/each}</div>{#if emptyText !== null}<span id={emptyId} class="empty">{emptyText}</span>{/if}

<!-- @component
One step of "Add filter" as a full-width listbox, named by the step: the
fields, a field's operators or its values. Each option is a stop of its own in
turn, and is chosen by a press; the walk around it hears the keys. An option's
hint is part of its name. With no option, the list itself holds the stop and
says why; its message is the very next element after it.
-->
