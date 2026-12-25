<script lang="ts">
  import { readKeyPress } from "@canonical/dataviews-core/bindings";
  import { CheckboxInput, TextInput } from "@canonical/svelte-ds-global-form";
  import { AssistiveText } from "../../../../../../common/AssistiveText/index.js";
  import { Button } from "../../../../../../common/Button/index.js";
  import { Icon } from "../../../../../../common/Icon/index.js";
  import { adoptEdit } from "../../../../../../reactivity/index.js";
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

  /** Up and Down move between the search and the checkboxes. */
  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLInputElement },
  ): void => {
    const id = event.currentTarget.dataset["control"] ?? "";
    if (filters.press(id, readKeyPress(event, null))) event.preventDefault();
  };
</script>

<!-- Choosing an option turns it over, and a checkbox tells of more than a press: the reset of a form that holds it tells every one. Only one that no longer shows what applies chooses. -->
<fieldset class="ds data-views-quick-filter-choices"><legend class="legend">{filter.legend}</legend>{#if search !== null}<div class="search"><Icon icon="search" /><!-- The text input has no search type: the role says what it is. Its name shows too, beside the search icon. --><TextInput role="searchbox" aria-label={search.label} placeholder={search.label} value={search.text} data-control={search.id} oninput={({ currentTarget }: { currentTarget: HTMLInputElement }) => filters.type(search.id, currentTarget.value)} onkeydown={handleKeyDown} /></div>{/if}<!-- Drawn from the start, so what it says is heard: the options on their way, how many arrived, and how many the search leaves. --><AssistiveText role="status">{filter.status}</AssistiveText><div class="options">{#if emptyText !== null}<p class="status">{emptyText}</p>{/if}{#each options as { id, label, checked, disabled, count, name, value }, index (id)}{@const ticked = adoptEdit<boolean, HTMLInputElement>(() => checked, (_, isTicked) => { if (isTicked !== checked) filters.choose(id); })}<label for="{optionId}-option-{index}" class="option"><CheckboxInput id="{optionId}-option-{index}" data-control={id} name={name ?? undefined} {value} bind:checked={ticked.get, ticked.set} {disabled} onkeydown={handleKeyDown} {@attach ticked.attach} />{label}{#if count !== null}<AssistiveText>, </AssistiveText><span class="count">{count}</span>{/if}</label>{/each}</div>{#if other !== null}<Button type="button" importance="tertiary" class="switch" data-control={other.id} onclick={() => filters.choose(other.id)}>{other.label}</Button>{/if}</fieldset>

<!-- @component
A choice's panel: a checkbox for each option, with its count as part of its
name. Each tick commits at once, and the panel stays open. Once scripts run, a
search narrows the options past ten, saying how many it leaves, Up and Down
move between it and the checkboxes, and a standing set can move to the other
set operator. While the server's options are on their way, and where there are
none, the panel says so.
-->
