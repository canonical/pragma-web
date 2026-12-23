<script lang="ts">
  import {
    isPlainClick,
    type QuickFilter,
    type QuickFilters,
    readKeyPress,
  } from "@canonical/dataviews-core/bindings";
  import HiddenFields from "../common/HiddenFields.svelte";
  import { getRoot } from "../DataViews/context.js";

  let { filter, filters }: { filter: QuickFilter; filters: QuickFilters } =
    $props();

  const uid = $props.id();
  const root = getRoot();
  const { label, appliedLabel, applied } = $derived(filter);
  let isOpen = $state(false);
  let panel = $state<HTMLElement>();
  let trigger = $state<HTMLElement>();
  let hadFocus = false;

  // A reader may open it before scripts run, when nothing heard it.
  $effect(() => {
    isOpen = panel?.matches(":popover-open") === true;
  });

  const press = (event: KeyboardEvent): void => {
    const { target } = event;
    if (!(target instanceof HTMLInputElement)) return;
    const caret = ["checkbox", "radio"].includes(target.type) ? null : target;
    const id = target.dataset["control"] ?? "";
    if (filters.press(id, readKeyPress(event, caret))) event.preventDefault();
  };
</script>

{#snippet name()}
  {#if appliedLabel === null}
    {label}
  {:else}
    <!-- One hidden span has the whole name, so its comma stays in place. -->
    <span aria-hidden="true">{label}</span>
    <span class="assistive">{label}, {appliedLabel}</span>
  {/if}
{/snippet}

{#if filter.arrangement === "words"}
  <div role="group" aria-labelledby={uid} class="ds filter-options">
    <span id={uid} class="label">{@render name()}</span>
    <!-- svelte-ignore a11y_no_redundant_roles -->
    <ul class="options" role="list">
      {#each filter.words as { id, label: word, current, excludedLabel, href } (id)}
        <li>
          {#snippet text()}
            {#if excludedLabel === null}
              {word}
            {:else}
              <span aria-hidden="true">{word}</span>
              <span class="assistive">{excludedLabel}</span>
            {/if}
          {/snippet}
          {#if root.hydrated}
            <button
              type="button"
              class="word"
              aria-pressed={filter.multiple ? current : undefined}
              aria-current={!filter.multiple && current ? true : undefined}
              onclick={(event) => {
                if (isPlainClick(event)) filters.choose(id);
              }}>{@render text()}</button
            >
          {:else if href !== null}
            <a class="word" {href} aria-current={current ? true : undefined}
              >{@render text()}</a
            >
          {:else}
            <span class="word" aria-current={current ? true : undefined}
              >{@render text()}</span
            >
          {/if}
        </li>
      {/each}
    </ul>
  </div>
{:else}
  <button
    bind:this={trigger}
    type="button"
    id={uid}
    class="ds button tertiary filter-button"
    popovertarget="{uid}-panel"
    aria-haspopup={root.hydrated ? "dialog" : undefined}
    aria-expanded={root.hydrated ? isOpen : undefined}
    aria-controls={root.hydrated ? `${uid}-panel` : undefined}
    >{@render name()}{#if applied > 0}<span class="ds badge" aria-hidden="true"
        >{applied}</span
      >{/if}</button
  >
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    bind:this={panel}
    id="{uid}-panel"
    popover
    role={root.hydrated ? "dialog" : undefined}
    aria-labelledby={root.hydrated ? uid : undefined}
    tabindex="-1"
    class="ds filter-button-panel surface"
    onkeydown={press}
    onbeforetoggle={({ newState }) => {
      if (newState === "closed") {
        hadFocus = panel?.contains(document.activeElement) === true;
      }
    }}
    ontoggle={({ newState }) => {
      isOpen = newState === "open";
      if (isOpen && panel) {
        // Not `moveFocus`: it would take a radio that Tab does not reach.
        const first = panel.querySelector<HTMLElement>(
          ":is(input, button):not(:disabled, [type=hidden], [tabindex^='-'])",
        );
        (first ?? panel).focus();
      }
      // The press that closed it can have moved focus on already.
      else if (hadFocus && document.activeElement === document.body) {
        trigger?.focus();
      }
    }}
  >
    <form
      class="body"
      data-control={filter.panelId}
      method={filter.hidden === null ? undefined : "get"}
      onsubmit={(event) => event.preventDefault()}
    >
      {#if filter.kind === "choices"}
        {@const { search } = filter}
        <fieldset class="ds data-views-quick-filter-choices">
          <legend class="legend">{filter.legend}</legend>
          {#if search !== null}
            <input
              type="text"
              role="searchbox"
              data-control={search.id}
              aria-label={search.label}
              placeholder={search.label}
              bind:value={
                () => search.text, (text) => filters.type(search.id, text)
              }
            />
          {/if}
          <span role="status" class="assistive">{filter.status}</span>
          <div class="options">
            {#if filter.emptyText !== null}
              <p class="status">{filter.emptyText}</p>
            {/if}
            {#each filter.options as { id, label: option, checked, disabled, count, name: key, value } (id)}
              <label class="option">
                <input
                  type="checkbox"
                  data-control={id}
                  name={key}
                  {value}
                  {disabled}
                  bind:checked={() => checked, () => filters.choose(id)}
                />{option}{#if count !== null}<span class="assistive">, </span
                  ><span class="count">{count}</span>{/if}</label
              >
            {/each}
          </div>
          {#if filter.switch !== null}
            {@const { id, label: other } = filter.switch}
            <button
              type="button"
              class="ds button tertiary switch"
              data-control={id}
              onclick={() => filters.choose(id)}>{other}</button
            >
          {/if}
        </fieldset>
      {:else if filter.kind === "presence"}
        {#if filter.emptyText !== null}
          <p>{filter.emptyText}</p>
        {:else}
          <fieldset class="ds data-views-quick-filter-presence">
            <legend class="legend">{label}</legend>
            {#each filter.choices as { id, label: choice, current, name: key, value } (id)}
              <label class="option">
                <input
                  type="radio"
                  data-control={id}
                  name={key ?? uid}
                  {value}
                  checked={current}
                  tabindex={root.hydrated && !current ? -1 : undefined}
                  onchange={() => filters.choose(id)}
                />{choice}</label
              >
            {/each}
          </fieldset>
        {/if}
      {:else}
        {#if filter.hint !== null}
          <p id="{uid}-hint" class="hint">{filter.hint}</p>
        {/if}
        {#each filter.inputs as { id, label: input, value, fault, name: key } (id)}
          <div class="ds data-views-quick-filter-typed">
            <label for="{uid}-{id}" class="label">{input}</label>
            <input
              id="{uid}-{id}"
              type={filter.kind === "date" ? "date" : "text"}
              inputmode={filter.kind === "number" ? "decimal" : undefined}
              data-control={id}
              name={key}
              {value}
              aria-invalid={fault === null ? undefined : true}
              aria-describedby={[
                filter.hint && `${uid}-hint`,
                fault && `${uid}-${id}-fault`,
              ]
                .filter(Boolean)
                .join(" ") || undefined}
              oninput={({ currentTarget }) =>
                filters.type(
                  id,
                  currentTarget.value,
                  !currentTarget.validity.badInput,
                )}
            />
            {#if fault !== null}
              <p id="{uid}-{id}-fault" class="error">{fault}</p>
            {/if}
          </div>
        {/each}
      {/if}
      {#if !root.hydrated && filter.hidden !== null}
        <HiddenFields fields={filter.hidden} />
        <button type="submit" class="ds button apply"
          >{root.messages.submitQuickFilter}</button
        >
      {/if}
    </form>
  </div>
{/if}
