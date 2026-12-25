<script lang="ts">
  import type { TextFilterOperator } from "@canonical/dataviews-core";
  import { Button } from "../../../../common/Button/index.js";
  import { adoptEdit } from "../../../../reactivity/index.js";
  import type { ControlOf, FilterCommands } from "../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/TextFilter/styles.css";

  const {
    control,
    filters,
  }: {
    control: ControlOf<"text">;
    filters: FilterCommands;
  } = $props();

  const inputId = $props.id();
  const feedbackId = `${inputId}-feedback`;
  const { id, match, message, clear } = $derived(control);

  // The form clears what applies as it is reset, so the field tells only of
  // what is typed.
  const text = adoptEdit<string, HTMLInputElement>(
    () => control.value,
    (input, _, isReset) => {
      if (!isReset) filters.type(id, input.value);
    },
  );
  /** A select tells of its form's reset as well, holding what it did. */
  const chooseMatch = (operator: TextFilterOperator): void => {
    if (match !== null && operator !== match.current) {
      filters.match(match.id, operator);
    }
  };
</script>

<!-- Bound, so text typed before scripts started is kept; the machine is told of it once the page is drawn as the server drew it. A reset selects the option marked as selected. -->
<div class="ds data-views-filters-text"><label for={inputId} class="label">{control.label}</label>{#if match !== null}<select class="operator" data-control={match.id} aria-label={match.label} bind:value={() => match.current, chooseMatch}>{#each match.options as { operator, label, disabled } (operator)}<option value={operator} selected={operator === match.current} {disabled}>{label}</option>{/each}</select>{/if}<input id={inputId} data-control={id} class="input" type="text" name={control.name ?? undefined} readonly={control.readOnly} aria-invalid={control.invalid} aria-describedby={message === null ? undefined : feedbackId} bind:value={text.get, text.set} {@attach text.attach} />{#if clear !== null}<Button type="button" importance="tertiary" class="clear" data-control={clear.id} onclick={() => filters.choose(clear.id)}>{clear.label}</Button>{/if}<!-- Drawn even when empty, so a message appearing is announced. --><p id={feedbackId} class="feedback" role="status">{message}</p></div>

<!-- @component
One text filter: the text a field must match, a select of how it matches, a
Clear, and why what is typed does not apply.

@implements ds:apps.subcomponent.data_views_filters-text_filter
-->
