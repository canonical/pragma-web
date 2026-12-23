<script lang="ts">
  import {
    createQueryBar,
    createQuickFilters,
    listHiddenFields,
    QUERY_KEYS,
    type QueryBarPreset,
    type QuickFiltersConfig,
    readKeyPress,
  } from "@canonical/dataviews-core/bindings";
  import type { HTMLInputAttributes } from "svelte/elements";
  import HiddenFields from "../common/HiddenFields.svelte";
  import Icon from "../common/Icon.svelte";
  import { getRoot } from "../DataViews/context.js";
  import DataViewsFilters from "../DataViewsFilters/DataViewsFilters.svelte";
  import followFocus from "../focus/followFocus.svelte.js";
  import useMachine from "../reactivity/useMachine.svelte.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";
  import QueryChip from "./QueryChip.svelte";
  import QuickFilter from "./QuickFilter.svelte";
  import Suggestions from "./Suggestions.svelte";

  let {
    label,
    quickFilters = [],
    presets = {},
  }: {
    label?: string | undefined;
    quickFilters?: QuickFiltersConfig["fields"] | undefined;
    presets?: Readonly<Record<string, readonly QueryBarPreset[]>> | undefined;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const bar = useMachine(createQueryBar, () => ({ presets }));
  const quick = useMachine(createQuickFilters, () => ({
    fields: quickFilters,
  }));
  const view = $derived(bar.state);
  const { messages } = $derived(root);
  const name = $derived(label ?? messages.queryBar({ noun: root.names.noun }));

  // The search alone is this form's: the rest goes with it, hidden.
  const href = useSpelled(root, () => {
    const { query } = root.provider.store;
    const { slice, window } = query.state.get();
    return query.spellHref({
      slice: { ...slice, search: null },
      window: { ...window, page: 1, cursor: null },
    });
  });
  const linked = $derived(href.current !== null);

  /** The input with the bar's Tab stop is the one its suggestions serve. */
  const combobox = (id: string, describedBy: string): HTMLInputAttributes => {
    const { suggestions, tabStop } = view;
    const isServed = tabStop === id && suggestions.status !== "closed";
    const highlighted =
      suggestions.status === "open" || suggestions.status === "loading"
        ? suggestions.highlighted
        : null;
    const hasFooter =
      isServed && "footer" in suggestions && suggestions.footer !== null;
    return {
      role: "combobox",
      autocomplete: "off",
      "aria-autocomplete": "list",
      "aria-expanded": isServed,
      "aria-controls": isServed ? `${uid}-listbox` : undefined,
      "aria-activedescendant":
        isServed && highlighted !== null
          ? `${uid}-option-${encodeURIComponent(highlighted)}`
          : undefined,
      "aria-describedby":
        [describedBy, hasFooter && `${uid}-footer`].filter(Boolean).join(" ") ||
        undefined,
      // A click in the text highlights nothing, so Tab takes what is typed.
      onclick: () => {
        if (isServed) bar.machine.highlight(null);
      },
    };
  };

  let quickPart = $state<HTMLElement>();
  const isInQuick = (target: EventTarget | null): boolean =>
    target instanceof Node && quickPart?.contains(target) === true;
  const readControl = (target: EventTarget | null): string | undefined =>
    target instanceof Element
      ? target.closest<HTMLElement>("[data-control]")?.dataset["control"]
      : undefined;
  const status = $derived(
    view.suggestions.status === "loading" || view.suggestions.status === "empty"
      ? view.suggestions.text
      : "",
  );
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="ds data-views-query-bar"
  data-hydrated={root.hydrated ? "" : undefined}
  data-control={root.hydrated ? "query-bar" : undefined}
  onkeydown={(event) => {
    const id = readControl(event.target);
    if (id === undefined || isInQuick(event.target)) return;
    const input =
      event.target instanceof HTMLInputElement ? event.target : null;
    if (bar.machine.press(id, readKeyPress(event, input))) {
      event.preventDefault();
    }
  }}
  onfocusout={({ relatedTarget }) => {
    // An open clause applies before the press on a quick filter lands.
    if (isInQuick(relatedTarget)) bar.machine.leave();
  }}
  {@attach followFocus(() => ({
    ...bar.machine,
    arrive: (id) => {
      if (isInQuick(document.activeElement)) bar.machine.leave();
      else bar.machine.arrive(id);
    },
  }))}
>
  <svelte:element
    this={linked ? "form" : "div"}
    class="search"
    role="search"
    method={linked ? "get" : undefined}
    onsubmit={(event: Event) => event.preventDefault()}
  >
    <div class="ds query-input">
      <!-- A press on the field's padding goes to its entry. -->
      <div
        class="content"
        role={root.hydrated ? "toolbar" : undefined}
        aria-label={root.hydrated ? name : undefined}
        aria-describedby={root.hydrated ? `${uid}-description` : undefined}
      >
        {#if view.clauses.length > 0}
          <!-- svelte-ignore a11y_no_redundant_roles -->
          <ul class="ds query-chips" role="list" aria-label={messages.appliedFilters}>
            {#each view.clauses as clause (clause.id)}
              <li>
                <QueryChip
                  {clause}
                  {combobox}
                  bar={bar.machine}
                  tabStop={view.tabStop}
                />
              </li>
            {/each}
          </ul>
        {/if}
        <input
          {...root.hydrated ? combobox("entry", "") : {}}
          type={root.hydrated ? "text" : "search"}
          class="ds query-input-entry"
          data-control="entry"
          tabindex={root.hydrated && view.tabStop !== "entry" ? -1 : 0}
          name={linked ? QUERY_KEYS.search : undefined}
          disabled={!root.hydrated && !linked}
          aria-label={name}
          placeholder={view.clauses.length > 0
            ? undefined
            : messages.queryBarPlaceholder}
          bind:value={
            () => view.text, (text) => bar.machine.type("entry", text)
          }
        />
      </div>
      {#if view.clearable}
        {#if !root.hydrated && view.clearHref !== null}
          <a
            id="{uid}-clear"
            class="ds button tertiary clear"
            href={view.clearHref}
            aria-label={messages.clearFiltersAndSearch}><Icon icon="close" /></a
          >
        {:else}
          <button
            id="{uid}-clear"
            type="button"
            class="ds button tertiary clear"
            aria-label={messages.clearFiltersAndSearch}
            disabled={!root.hydrated}
            onclick={() => bar.machine.clear()}><Icon icon="close" /></button
          >
        {/if}
      {/if}
      {#if root.hydrated}
        <span id="{uid}-description" hidden>{messages.queryBarDescription}</span>
        <Suggestions
          {uid}
          label={name}
          suggestions={view.suggestions}
          bar={bar.machine}
        />
      {/if}
      <span role="status" class="assistive">{status}</span>
    </div>
    {#if linked}
      <HiddenFields
        fields={listHiddenFields(href.current, [QUERY_KEYS.search])}
      />
    {/if}
  </svelte:element>
  {#if quick.state.filters.length > 0}
    <div
      bind:this={quickPart}
      class="quick-filters"
      onfocusin={({ target }) => {
        const id = readControl(target);
        if (id !== undefined) quick.machine.arrive(id);
      }}
      onfocusoutcapture={({ target, relatedTarget }) => {
        // Focus going to a chip arrives before what is typed here applies,
        // which can remove that very chip.
        const next = readControl(relatedTarget);
        if (next !== undefined && !isInQuick(relatedTarget)) {
          bar.machine.arrive(next);
        }
        const id = readControl(target);
        if (id !== undefined) quick.machine.leave(id);
      }}
      {@attach followFocus(() => ({
        state: quick.machine.state,
        focused: quick.machine.focused,
      }))}
    >
      {#each quick.state.filters as filter (filter.field)}
        <QuickFilter {filter} filters={quick.machine} />
      {/each}
    </div>
  {/if}
  {#if view.notices.length > 0}
    <div class="ds data-views-query-bar-message-line messages">
      {#each view.notices as { id, severity, text, mergeLabel, mergeHref } (id)}
        <p class="message" data-severity={severity}>
          <span class="text">{text}</span>
          {#if mergeLabel !== null && root.hydrated}
            <!-- A press takes no focus, so the button stays under it. -->
            <button
              type="button"
              class="ds button tertiary action"
              onmousedown={(event) => event.preventDefault()}
              onclick={() => bar.machine.merge(id)}>{mergeLabel}</button
            >
          {:else if mergeLabel !== null && mergeHref !== null}
            <a class="action" href={mergeHref}>{mergeLabel}</a>
          {/if}
        </p>
      {/each}
    </div>
  {/if}
  {#if linked && !root.hydrated}
    <details class="ds data-views-query-bar-filters-disclosure">
      <summary class="summary"
        >{messages.filtersDisclosure({ applied: view.applied })}</summary
      >
      <DataViewsFilters />
    </details>
  {/if}
</div>
