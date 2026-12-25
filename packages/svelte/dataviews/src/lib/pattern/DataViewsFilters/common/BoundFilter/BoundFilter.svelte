<script lang="ts">
  import { Button } from "../../../../common/Button/index.js";
  import { adoptEdit } from "../../../../reactivity/index.js";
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

  /**
   * Tell the machine what is typed, and whether it reads at all. The form
   * clears what applies as it is reset.
   */
  const report = (
    input: HTMLInputElement,
    _: unknown,
    isReset: boolean,
  ): void => {
    if (!isReset) filters.type(id, input.value, !input.validity.badInput);
  };
  // A number field hands a binding a number, and the others their text.
  const number = adoptEdit<string | number | null, HTMLInputElement>(
    () => control.value,
    report,
  );
  const text = adoptEdit<string, HTMLInputElement>(() => control.value, report);
</script>

<!-- Each field is bound, so what was typed before scripts started is kept; a binding needs the type written out, so each type has its own field, of which one is drawn. -->
<div class="ds data-views-filters-bound"><label for={inputId} class="label">{control.label}</label>{#if control.type === "number"}<input type="number" step="any" id={inputId} data-control={id} class="input" min={control.min ?? undefined} max={control.max ?? undefined} name={control.name ?? undefined} readonly={control.readOnly} aria-invalid={control.invalid} aria-describedby={describedBy || undefined} bind:value={number.get, number.set} {@attach number.attach} />{:else if control.type === "date"}<input type="date" id={inputId} data-control={id} class="input" min={control.min ?? undefined} max={control.max ?? undefined} name={control.name ?? undefined} readonly={control.readOnly} aria-invalid={control.invalid} aria-describedby={describedBy || undefined} bind:value={text.get, text.set} {@attach text.attach} />{:else}<input type="text" id={inputId} data-control={id} class="input" min={control.min ?? undefined} max={control.max ?? undefined} name={control.name ?? undefined} readonly={control.readOnly} aria-invalid={control.invalid} aria-describedby={describedBy || undefined} bind:value={text.get, text.set} {@attach text.attach} />{/if}{#if clear !== null}<Button type="button" importance="tertiary" class="clear" data-control={clear.id} onclick={() => filters.choose(clear.id)}>{clear.label}</Button>{/if}{#if hint !== null}<p id={hintId} class="hint">{hint}</p>{/if}<!-- Drawn even when empty, so a message appearing is announced. --><p id={feedbackId} class="feedback" role="status">{message}</p></div>

<!-- @component
One bound of a number or date field: a native input carrying the schema's
limits, the least or greatest value a record holds as a hint, a Clear, and
why what is typed does not apply.

@implements ds:apps.subcomponent.data_views_filters-bound_filter
-->
