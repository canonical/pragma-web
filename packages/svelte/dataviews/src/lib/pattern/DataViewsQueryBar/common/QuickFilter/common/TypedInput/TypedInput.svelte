<script lang="ts">
  import { readKeyPress } from "@canonical/dataviews-core/bindings";
  import { DateInput, TextInput } from "@canonical/svelte-ds-global-form";
  import type { PanelFilter, QuickFilterCommands } from "../../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/TypedInput/styles.css";

  const {
    kind,
    input,
    hintId,
    filters,
  }: {
    kind: PanelFilter<"number" | "date" | "text">["kind"];
    input: PanelFilter<"number" | "date" | "text">["inputs"][number];
    /** The id of the hint that describes every input of the panel. */
    hintId?: string | undefined;
    filters: QuickFilterCommands;
  } = $props();

  const baseId = $props.id();
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;
  const { id, label, value, fault, name } = $derived(input);
  const describedBy = $derived(
    [hintId, fault === null ? undefined : errorId]
      .filter((one) => one !== undefined)
      .join(" ") || undefined,
  );
  const Input = $derived(kind === "date" ? DateInput : TextInput);
  type TypedEvent = { currentTarget: HTMLInputElement };
</script>

<div class="ds data-views-quick-filter-typed"><div class="field"><span id={labelId} class="label">{label}</span><Input name={name ?? undefined} {value} inputmode={kind === "number" ? "decimal" : undefined} data-control={id} aria-labelledby={labelId} aria-invalid={fault === null ? undefined : true} aria-describedby={describedBy} oninput={({ currentTarget }: TypedEvent) => filters.type(id, currentTarget.value, !currentTarget.validity.badInput)} onkeydown={(event: KeyboardEvent & TypedEvent) => { if (filters.press(id, readKeyPress(event, event.currentTarget))) event.preventDefault(); }} /></div>{#if fault !== null}<p id={errorId} class="error">{fault}</p>{/if}</div>

<!-- @component
One typed value of a quick filter's panel: a labelled input showing the value
that applies, a date in a native date input. Enter, or leaving the input,
commits what was typed; emptied, it removes the value. A value that does not
read keeps the one that applied: the input is marked invalid and described by
why. A date with a part cleared or half typed reads as empty, and is told so.
-->
