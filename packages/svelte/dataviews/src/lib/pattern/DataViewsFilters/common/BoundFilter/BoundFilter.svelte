<script lang="ts">
  import { Button } from "../../../../common/Button/index.js";
  import type { ControlOf, FilterCommands } from "../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/BoundFilter/styles.css";

  const {
    control,
    filters,
  }: {
    control: ControlOf<"number" | "date">;
    filters: FilterCommands;
  } = $props();

  const inputId = $props.id();
  const feedbackId = `${inputId}-feedback`;
  const hintId = `${inputId}-hint`;
  const { id, hint, message, clear } = $derived(control);
  const describedBy = $derived(
    [hint === null ? null : hintId, message === null ? null : feedbackId]
      .filter((describer) => describer !== null)
      .join(" "),
  );
</script>

<div class="ds data-views-filters-bound"><label for={inputId} class="label">{control.label}</label><input id={inputId} data-control={id} class="input" type={control.type} min={control.min ?? undefined} max={control.max ?? undefined} step={control.type === "number" ? "any" : undefined} name={control.name ?? undefined} value={control.value} readonly={control.readOnly} aria-invalid={control.invalid} aria-describedby={describedBy || undefined} oninput={({ currentTarget }) => filters.type(id, currentTarget.value, !currentTarget.validity.badInput)} />{#if clear !== null}<Button type="button" importance="tertiary" class="clear" data-control={clear.id} onclick={() => filters.choose(clear.id)}>{clear.label}</Button>{/if}{#if hint !== null}<p id={hintId} class="hint">{hint}</p>{/if}<!-- Drawn even when empty, so a message appearing is announced. --><p id={feedbackId} class="feedback" role="status">{message}</p></div>

<!-- @component
One bound of a number or date field: a native input carrying the schema's
limits, the least or greatest value a record holds as a hint, a Clear, and
why what is typed does not apply.

@implements ds:apps.subcomponent.data_views_filters-bound_filter
-->
