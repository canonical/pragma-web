<script lang="ts">
  import { isPlainClick } from "@canonical/dataviews-core/bindings";
  import { AssistiveText } from "../../common/AssistiveText/index.js";
  import { ConditionMark } from "../../common/ConditionMark/index.js";
  import { useScripted } from "../../reactivity/index.js";
  import type { FilterOptionsOption, FilterOptionsProps } from "./types.js";
  import "@canonical/styles-dataviews/component/FilterOptions/styles.css";

  const {
    label,
    options,
    multiple = false,
    condition,
    appliedLabel,
    class: className,
    ...rest
  }: FilterOptionsProps = $props();

  const scope = useScripted();
  const labelId = $props.id();

  // Once scripts run, a plain click chooses in place; a new tab still
  // follows the address.
  const choose = (event: MouseEvent, option: FilterOptionsOption): void => {
    if (option.onselect === undefined || !isPlainClick(event)) return;
    event.preventDefault();
    event.stopPropagation();
    option.onselect();
  };
</script>

{#snippet name()}{#if typeof label === "string"}{label}{:else}{@render label()}{/if}{/snippet}

{#snippet text(option: FilterOptionsOption)}{#if option.excludedLabel !== undefined}<ConditionMark class="mark" condition="exclusion" /><!-- While excluded, the name says so in the host's words. --><span aria-hidden="true">{option.label}</span><AssistiveText>{option.excludedLabel}</AssistiveText>{:else}{option.label}{/if}{#if option.count !== undefined}<span class="count"><!-- The comma reads the count apart from the word, unseen. --><AssistiveText>{", "}</AssistiveText>{option.count}</span>{/if}{/snippet}

{#snippet word(option: FilterOptionsOption)}{#if option.href !== undefined}<a class={["word", option.excludedLabel !== undefined && "excluded"]} href={option.href} aria-current={option.current ? "true" : undefined} onclick={(event) => choose(event, option)}>{@render text(option)}</a>{:else if !scope.scripted}<!-- Nothing to lead to and nothing to run it: text, still marked. --><span class={["word", option.excludedLabel !== undefined && "excluded"]} aria-current={option.current ? "true" : undefined}>{@render text(option)}</span>{:else}<!-- A word among several toggles; one at a time is the current one. --><button type="button" class={["word", option.excludedLabel !== undefined && "excluded"]} aria-pressed={multiple ? option.current : undefined} aria-current={!multiple && option.current ? "true" : undefined} onclick={() => option.onselect?.()}>{@render text(option)}</button>{/if}{/snippet}

<!-- The words are links and buttons, not form controls, so a fieldset would claim a form that is not there. -->
<div {...rest} role="group" aria-labelledby={labelId} class={["ds filter-options", className]}><span id={labelId} class="label"><!-- While something applies, one hidden span carries the whole name, so no browser spaces its comma apart. -->{#if appliedLabel === undefined}{@render name()}{:else}<span aria-hidden="true">{@render name()}</span><AssistiveText>{@render name()}, {appliedLabel}</AssistiveText>{#if condition !== undefined}<ConditionMark class="mark" {condition} />{/if}{/if}</span>
  <!-- The explicit role keeps the list's semantics where a browser drops them once its bullets are removed. -->
  <!-- svelte-ignore a11y_no_redundant_roles -->
  <ul class="options" role="list">{#each options as option (option.value)}<li>{@render word(option)}</li>{/each}</ul></div>

<!-- @component
Filter options show one filter's values as words, beside its name, for a
filter of few values. Each word is a link where it has an address, so it
works before scripts run; the word that applies is marked current. With one
word at a time, they behave as a radio group whose first word is usually
"All"; with several, as toggles. While something applies, the name carries
the host's words for it and the mark of its Condition, and an excluded value
shows the Exclusion mark. Unlike **FilterButton**, the values show without
opening anything. Unlike **Chip**, a word offers a value rather than standing
for one applied. Several filters line up in a **FilterOptions.Grid**, one per
line.

It is private to the package: the query bar draws it, and no entry exports
it.

@implements ds:global_dataviews.component.filter_options
-->
