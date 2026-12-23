<script lang="ts">
  import {
    createAnnouncer,
    createQueryBar,
    createQuickFilters,
    ENTRY_ID,
    listHiddenFields,
    QUERY_KEYS,
    type QueryBarPreset,
    type QuickFiltersConfig,
    readKeyPress,
  } from "@canonical/dataviews-core/bindings";
  import type { HTMLInputAttributes } from "svelte/elements";
  import HiddenFields from "../common/HiddenFields.svelte";
  import Icon from "../common/Icon.svelte";
  import { type DataViewsRoot, getRoot } from "../DataViews/context.js";
  import DataViewsFilters from "../DataViewsFilters/DataViewsFilters.svelte";
  import { reportFocus, serveFocus } from "../focus/followFocus.svelte.js";
  import useMachine from "../reactivity/useMachine.svelte.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";
  import QueryChip from "./QueryChip.svelte";
  import QuickFilter from "./QuickFilter.svelte";
  import Sheet from "./Sheet.svelte";
  import Suggestions from "./Suggestions.svelte";
  import spellWithoutSearch from "./spellWithoutSearch.js";

  let {
    label,
    quickFilters = [],
    presets = {},
  }: {
    label?: string | undefined;
    quickFilters?: QuickFiltersConfig["fields"] | undefined;
    presets?: Readonly<Record<string, readonly QueryBarPreset[]>> | undefined;
  } = $props();

  /** What the stylesheet's container query counts as narrow. */
  const NARROW_WIDTH_REM = 37.5;

  const uid = $props.id();
  const root = getRoot();
  // While the sheet is open, the bar speaks through the sheet's own region:
  // the page's cannot be heard behind a modal dialog.
  let isSheetOpen = $state(false);
  const region = createAnnouncer<string>();
  const speaking: DataViewsRoot = Object.create(root, {
    announcer: {
      value: {
        announce: (...said) =>
          (isSheetOpen ? region : root.announcer).announce(...said),
      } satisfies DataViewsRoot["announcer"],
    },
  });
  const bar = useMachine(createQueryBar, () => ({ presets }), speaking);
  const quick = useMachine(
    createQuickFilters,
    () => ({ fields: quickFilters }),
    speaking,
  );
  const view = $derived(bar.state);
  const { messages } = $derived(root);
  // Narrow, the entry only searches, and is named so.
  const name = $derived.by(() => {
    const { noun } = root.names;
    return (
      label ??
      (view.searchOnly
        ? messages.searchEntry({ noun })
        : messages.queryBar({ noun }))
    );
  });

  let element: HTMLElement;
  let entry: HTMLInputElement;
  let width = $state.raw<DOMRectReadOnly>();
  const isNarrow = $derived.by(() => {
    if (width === undefined) return false;
    const { fontSize } = getComputedStyle(document.documentElement);
    return width.width < NARROW_WIDTH_REM * Number.parseFloat(fontSize);
  });
  // Where focus last went among what one width hides: the browser drops the
  // focus of what the stylesheet hides before anything here hears of it.
  let lastArea: string | undefined;
  const readArea = (target: EventTarget | null): string | undefined =>
    [".query-chips", ".summary"].find((area) =>
      element.querySelector(area)?.contains(target as Node | null),
    );
  let wasNarrow = false;
  $effect(() => {
    if (isNarrow === wasNarrow) return;
    wasNarrow = isNarrow;
    const hadFocus = lastArea === (isNarrow ? ".query-chips" : ".summary");
    bar.machine.setSearchOnly(isNarrow);
    // Widened with the sheet open, as a phone turned: what opened it is gone.
    const sheet = document.getElementById(`${uid}-sheet`);
    const wasOpen =
      !isNarrow && sheet instanceof HTMLDialogElement && sheet.open;
    if (wasOpen) sheet.close();
    if (hadFocus || wasOpen) entry.focus();
  });

  // The search alone is this form's: the rest goes with it, hidden.
  const href = useSpelled(root, () =>
    spellWithoutSearch(root.provider.store.query),
  );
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

<svelte:document
  onfocusin={({ target }) => {
    lastArea = readArea(target);
  }}
  onpointerdown={({ target }) => {
    if (readArea(target) !== lastArea) lastArea = undefined;
  }}
/>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  bind:this={element}
  bind:contentRect={width}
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
  {@attach serveFocus(
    () => bar.machine,
    // Narrow, the summary button is in the bar too, and keeps its focus.
    () => ({ onlyIfLost: view.searchOnly }),
  )}
  {@attach reportFocus(() => {
    const { arrive, leave } = bar.machine;
    return {
      arrive: (id) => {
        if (isInQuick(document.activeElement)) leave();
        else arrive(id);
      },
      leave,
    };
  })}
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
        aria-describedby={root.hydrated && !view.searchOnly
          ? `${uid}-description`
          : undefined}
      >
        {#if !view.searchOnly && view.clauses.length > 0}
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
          bind:this={entry}
          {...root.hydrated ? combobox(ENTRY_ID, "") : {}}
          type={root.hydrated ? "text" : "search"}
          class="ds query-input-entry"
          data-control={ENTRY_ID}
          tabindex={root.hydrated && view.tabStop !== ENTRY_ID ? -1 : 0}
          name={linked ? QUERY_KEYS.search : undefined}
          disabled={!root.hydrated && !linked}
          aria-label={name}
          placeholder={view.searchOnly
            ? messages.searchEntryPlaceholder
            : view.clauses.length > 0
              ? undefined
              : messages.queryBarPlaceholder}
          bind:value={
            () => view.text, (text) => bar.machine.type(ENTRY_ID, text)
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
      onfocusoutcapture={({ relatedTarget }) => {
        // Focus going to a chip arrives before what is typed here applies,
        // which can remove that very chip.
        const next = readControl(relatedTarget);
        if (next !== undefined && !isInQuick(relatedTarget)) {
          bar.machine.arrive(next);
        }
      }}
      {@attach serveFocus(() => quick.machine)}
      {@attach reportFocus(() => quick.machine, { atOnce: true })}
    >
      {#each quick.state.filters as filter (filter.field)}
        <QuickFilter {filter} filters={quick.machine} />
      {/each}
    </div>
  {/if}
  <button
    type="button"
    class="ds button data-views-query-bar-summary-button summary"
    commandfor="{uid}-sheet"
    command="show-modal"
    onclick={({ currentTarget }) => {
      // WebKit focuses no button it presses, and the dialog gives focus back
      // to what had it.
      currentTarget.focus({ preventScroll: true });
      for (const panel of element.querySelectorAll<HTMLElement>(
        ".filter-button-panel",
      )) {
        if (panel.matches(":popover-open")) panel.hidePopover();
      }
      isSheetOpen = true;
    }}
  >
    {#if view.applied === 0}
      {messages.filters}
    {:else}
      {@const applied = messages.filtersApplied({ applied: view.applied })}
      <span aria-hidden="true">{messages.filters}</span>
      <span class="assistive">{messages.filters}, {applied}</span>
      <span class="ds badge" title={applied} aria-hidden="true"
        >{view.applied}</span
      >
    {/if}
  </button>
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
<!-- Beside the bar, whose keys and focus never hear the sheet. -->
<Sheet
  id="{uid}-sheet"
  root={speaking}
  {region}
  bar={bar.machine}
  {view}
  isLinked={linked}
  bind:isOpen={isSheetOpen}
/>
