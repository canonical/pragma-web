<script lang="ts">
  import { readKeyPress } from "@canonical/dataviews-core/bindings";
  import { CheckboxInput, TextInput } from "@canonical/svelte-ds-global-form";
  import { AssistiveText } from "../../../../../../common/AssistiveText/index.js";
  import { Button } from "../../../../../../common/Button/index.js";
  import { Icon } from "../../../../../../common/Icon/index.js";
  import {
    adoptEdit,
    followReset,
  } from "../../../../../../reactivity/index.js";
  import type { PanelFilter, QuickFilterCommands } from "../../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/ChoicesPanel/styles.css";

  const {
    filter,
    filters,
  }: {
    filter: PanelFilter<"choices">;
    filters: QuickFilterCommands;
  } = $props();

  const optionId = $props.id();
  const { search, options, emptyText, switch: other } = $derived(filter);

  // Drawn only once scripts run, so no early edit is ever told of.
  const searching = adoptEdit<string, HTMLInputElement>(
    () => search?.text ?? "",
    (_, text) => {
      if (search !== null) filters.type(search.id, text);
    },
  );
  /**
   * Has every option drawn turned back, and the search emptied, as the reset
   * of a form that holds the panel does.
   */
  const clear = (): void => {
    for (const { id, checked } of options) if (checked) filters.choose(id);
    if (search !== null) filters.type(search.id, "");
  };

  /** Up and Down move between the search and the checkboxes. */
  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLInputElement },
  ): void => {
    const id = event.currentTarget.dataset["control"] ?? "";
    if (filters.press(id, readKeyPress(event, null))) event.preventDefault();
  };
</script>

<!-- Choosing an option turns it over: only a checkbox that no longer shows what applies chooses. -->
<fieldset class="ds data-views-quick-filter-choices" {@attach followReset(clear)}><legend class="legend">{filter.legend}</legend>{#if search !== null}<div class="search"><Icon icon="search" /><!-- The text input has no search type: the role says what it is. Its name shows too, beside the search icon. --><TextInput role="searchbox" aria-label={search.label} placeholder={search.label} bind:value={searching.get, searching.set} data-control={search.id} onkeydown={handleKeyDown} {@attach searching.attach} /></div>{/if}<!-- Drawn from the start, so what it says is heard: the options on their way, how many arrived, and how many the search leaves. --><AssistiveText role="status">{filter.status}</AssistiveText><div class="options">{#if emptyText !== null}<p class="status">{emptyText}</p>{/if}{#each options as { id, label, checked, disabled, count, name, value }, index (id)}{@const ticked = adoptEdit<boolean, HTMLInputElement>(() => checked, (_, isTicked) => { if (isTicked !== checked) filters.choose(id); })}<label for="{optionId}-option-{index}" class="option"><CheckboxInput id="{optionId}-option-{index}" data-control={id} name={name ?? undefined} {value} bind:checked={ticked.get, ticked.set} {disabled} onkeydown={handleKeyDown} {@attach ticked.attach} />{label}{#if count !== null}<AssistiveText>{", "}</AssistiveText><span class="count">{count}</span>{/if}</label>{/each}</div>{#if other !== null}<Button type="button" importance="tertiary" class="switch" data-control={other.id} onclick={() => filters.choose(other.id)}>{other.label}</Button>{/if}</fieldset>

<!-- @component
A choice's panel: a checkbox for each option, with its count as part of its
name. Each tick commits at once, and the panel stays open. Once scripts run, a
search narrows the options past ten, saying how many it leaves, Up and Down
move between it and the checkboxes, and a standing set can move to the other
set operator. While the server's options are on their way, and where there are
none, the panel says so.
-->
