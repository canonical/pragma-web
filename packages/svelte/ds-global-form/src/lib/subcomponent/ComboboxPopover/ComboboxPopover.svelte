<script lang="ts">
  import { DEFAULT_COMBOBOX_POPOVER_MESSAGES } from "./constants.js";
  import type {
    ComboboxGroupSelectionState,
    ComboboxOption,
    ComboboxOptionGroup,
    ComboboxPopoverProps,
  } from "./types.js";
  import {
    areValueSetsEqual,
    clearSelectableOptions,
    collectNavigableOptions,
    filterComboboxItems,
    flattenComboboxOptions,
    getComboboxGroupKey,
    getComboboxOptionId,
    getGroupSelectionState,
    isComboboxOptionGroup,
    partitionGroupedItems,
    selectAllOptions,
    toggleGroupSelection,
    toggleOptionSelection,
  } from "./utils/index.js";
  import "./styles.css";

  const componentCssClassName = "ds combobox-popover";

  let {
    items,
    selectedValues = $bindable<string[]>([]),
    onselectedvalueschange,
    onoptionselect,
    multiple = false,
    open,
    listLabel,
    listLabelledBy,
    listId,
    highlightedValue = $bindable<string | undefined>(undefined),
    onhighlightchange,
    showSearch = false,
    searchValue = $bindable(""),
    onsearchchange,
    filterOption,
    showGroupCounts = false,
    showFooter = false,
    initialSelectedValues,
    onreset,
    emptyState,
    messages: messageOverrides,
    rootPath = "/icons",
    class: className,
    popover,
    hidden,
    ...rest
  }: ComboboxPopoverProps = $props();

  const generatedId = $props.id();
  const resolvedListId = $derived(listId ?? `${generatedId}-list`);
  const messages = $derived({
    ...DEFAULT_COMBOBOX_POPOVER_MESSAGES,
    ...messageOverrides,
  });

  let groupExpansionOverrides = $state<Record<string, boolean>>({});

  const expandedGroups = $derived.by(() => {
    const expanded = new Set<string>();
    for (const item of items) {
      if (isComboboxOptionGroup(item)) {
        const key = getComboboxGroupKey(item);
        const isExpanded =
          key in groupExpansionOverrides
            ? groupExpansionOverrides[key]
            : item.defaultExpanded !== false;
        if (isExpanded) {
          expanded.add(key);
        }
      }
    }
    return expanded;
  });

  const hasActiveSearch = $derived(showSearch && searchValue.trim() !== "");
  const visibleItems = $derived(
    showSearch
      ? filterComboboxItems(items, searchValue, filterOption)
      : [...items],
  );
  const visibleFlatOptions = $derived(flattenComboboxOptions(visibleItems));
  const navigableOptions = $derived(
    collectNavigableOptions(visibleItems, expandedGroups, hasActiveSearch),
  );
  const hasGroups = $derived(visibleItems.some(isComboboxOptionGroup));
  const groupedSections = $derived(partitionGroupedItems(visibleItems));
  const selectedSet = $derived(new Set(selectedValues));

  // Sync the native Popover API when the `popover` attribute is in use.
  const syncPopover = (el: HTMLDivElement) => {
    if (popover === undefined || open === undefined) {
      return;
    }
    const isCurrentlyOpen = el.matches(":popover-open");
    if (open && !isCurrentlyOpen) {
      el.showPopover();
    } else if (!open && isCurrentlyOpen) {
      el.hidePopover();
    }
  };

  // Keep the keyboard-highlighted option visible inside the scrollable list.
  $effect(() => {
    if (highlightedValue === undefined) {
      return;
    }
    const optionId = getComboboxOptionId(resolvedListId, highlightedValue);
    document.getElementById(optionId)?.scrollIntoView({ block: "nearest" });
  });

  const syncIndeterminate =
    (state: ComboboxGroupSelectionState) => (input: HTMLInputElement) => {
      input.indeterminate = state === "indeterminate";
    };

  const updateHighlight = (next: string | undefined) => {
    highlightedValue = next;
    onhighlightchange?.(next);
  };

  const updateSelection = (next: string[]) => {
    selectedValues = next;
    onselectedvalueschange?.(next);
  };

  const handleSearchInput = (
    event: Event & { currentTarget: HTMLInputElement },
  ) => {
    const nextQuery = event.currentTarget.value;
    searchValue = nextQuery;
    updateHighlight(undefined);
    onsearchchange?.(nextQuery);
  };

  const handleOptionActivate = (
    option: ComboboxOption,
    isDisabled: boolean,
  ) => {
    if (isDisabled) {
      return;
    }
    onoptionselect?.(option);
    updateSelection(
      toggleOptionSelection(selectedValues, option.value, multiple),
    );
  };

  const handleSearchKeyDown = (event: KeyboardEvent) => {
    if (navigableOptions.length === 0) {
      if (event.key === "Escape" && searchValue !== "") {
        event.preventDefault();
        searchValue = "";
        onsearchchange?.("");
      }
      return;
    }

    const currentIndex =
      highlightedValue === undefined
        ? -1
        : navigableOptions.findIndex(
            (option) => option.value === highlightedValue,
          );

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex =
        currentIndex < navigableOptions.length - 1 ? currentIndex + 1 : 0;
      updateHighlight(navigableOptions[nextIndex].value);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const nextIndex =
        currentIndex > 0 ? currentIndex - 1 : navigableOptions.length - 1;
      updateHighlight(navigableOptions[nextIndex].value);
    } else if (event.key === "Home") {
      event.preventDefault();
      updateHighlight(navigableOptions[0].value);
    } else if (event.key === "End") {
      event.preventDefault();
      updateHighlight(navigableOptions[navigableOptions.length - 1].value);
    } else if (event.key === "Enter" && currentIndex >= 0) {
      event.preventDefault();
      handleOptionActivate(navigableOptions[currentIndex], false);
    } else if (event.key === "Escape" && searchValue !== "") {
      event.preventDefault();
      searchValue = "";
      updateHighlight(undefined);
      onsearchchange?.("");
    }
  };

  const handleToggleGroupExpand = (group: ComboboxOptionGroup) => {
    const key = getComboboxGroupKey(group);
    groupExpansionOverrides = {
      ...groupExpansionOverrides,
      [key]: !expandedGroups.has(key),
    };
  };

  const handleToggleGroupSelection = (group: ComboboxOptionGroup) => {
    updateSelection(toggleGroupSelection(selectedValues, group));
  };

  const visibleEnabledOptions = $derived(
    visibleFlatOptions.filter((option) => !option.disabled),
  );
  const isSelectAllDisabled = $derived(
    visibleEnabledOptions.length === 0 ||
      visibleEnabledOptions.every((option) => selectedSet.has(option.value)),
  );

  const clearedValues = $derived(clearSelectableOptions(selectedValues, items));
  const isClearDisabled = $derived(
    clearedValues.length === selectedValues.length,
  );

  const showReset = $derived(
    initialSelectedValues !== undefined || onreset !== undefined,
  );
  const isResetDisabled = $derived(
    initialSelectedValues !== undefined &&
      areValueSetsEqual(selectedValues, initialSelectedValues),
  );

  const handleSelectAll = () => {
    updateSelection(selectAllOptions(selectedValues, visibleItems));
  };

  const handleClear = () => {
    updateSelection(clearedValues);
  };

  const handleReset = () => {
    if (initialSelectedValues !== undefined) {
      updateSelection([...initialSelectedValues]);
    }
    onreset?.();
  };

  const activeDescendantId = $derived(
    highlightedValue !== undefined &&
      navigableOptions.some((option) => option.value === highlightedValue)
      ? getComboboxOptionId(resolvedListId, highlightedValue)
      : undefined,
  );

  // Inline .ds.badge and .ds.icon markup is used while @canonical/svelte-ds-global
  // is not a runtime dependency of @canonical/svelte-ds-global-form and Svelte Icon
  // is not yet on main. Adopt Badge and Icon from @canonical/svelte-ds-global once
  // they land and the runtime dependency is added.
  const resolvedListLabel = $derived(
    listLabelledBy ? undefined : (listLabel ?? "Options"),
  );
  const isInlineHidden = $derived(popover === undefined && open === false);
  const isEmpty = $derived(visibleFlatOptions.length === 0);
</script>

{#snippet icon(name: string)}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon" aria-hidden="true"><use href={`${rootPath}/${name}.svg#${name}`}></use></svg>{/snippet}

{#snippet optionRow(option: ComboboxOption, isIndented: boolean, inheritedDisabled: boolean)}
  {@const isDisabled = Boolean(inheritedDisabled || option.disabled)}
  {@const isSelected = selectedSet.has(option.value)}
  {@const isHighlighted = !isDisabled && highlightedValue === option.value}
  {@const optionId = getComboboxOptionId(resolvedListId, option.value)}
  <!-- Keyboard activation is owned by the combobox input via aria-activedescendant. -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    id={optionId}
    role="option"
    tabindex={-1}
    aria-selected={isSelected}
    aria-disabled={isDisabled || undefined}
    class={["option", isIndented && "indented", isHighlighted && "highlighted"]}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => handleOptionActivate(option, isDisabled)}
  >
    {#if multiple}<span class="checkbox" aria-hidden="true">{#if isSelected}{@render icon("checkmark")}{/if}</span>{/if}
    <span class="label" lang={option.lang}>{option.label}</span>
    {#if option.count !== undefined}<span class="count">{option.count}</span>{/if}
  </div>
{/snippet}

{#snippet groupSection(group: ComboboxOptionGroup, index: number)}
  {@const groupKey = getComboboxGroupKey(group)}
  {@const isExpanded = hasActiveSearch || expandedGroups.has(groupKey)}
  {@const isDisabled = Boolean(group.disabled)}
  {@const isSelectable = multiple && group.selectable !== false}
  {@const groupSelection = getGroupSelectionState(group, selectedSet)}
  {@const isCheckboxDisabled = isDisabled || groupSelection.enabledCount === 0}
  {@const isHeaderActive = groupSelection.state !== "unchecked"}
  {@const groupLabelId = `${resolvedListId}-group-label-${index}`}
  {@const groupCheckboxId = `${resolvedListId}-group-checkbox-${index}`}
  {@const groupOptionsId = `${resolvedListId}-group-options-${index}`}
  {@const badgeCount =
    group.count !== undefined
      ? group.count
      : showGroupCounts && groupSelection.selectedCount > 0
        ? groupSelection.selectedCount
        : undefined}
  <fieldset class="group" aria-labelledby={groupLabelId}>
    {#if isSelectable}
      <div class="group-header" aria-disabled={isDisabled || undefined}>
        <button
          type="button"
          class="group-toggle"
          disabled={isDisabled}
          aria-expanded={isExpanded}
          aria-controls={groupOptionsId}
          aria-label={isExpanded ? messages.collapseGroup(group.label) : messages.expandGroup(group.label)}
          onclick={() => handleToggleGroupExpand(group)}
        >
          <span class={["chevron", !isExpanded && "collapsed"]} aria-hidden="true">
            {@render icon(isExpanded ? "chevron-down" : "chevron-right")}
          </span>
        </button>
        <label for={groupCheckboxId} class="group-checkbox-label">
          <span class="checkbox-control">
            <input
              id={groupCheckboxId}
              type="checkbox"
              class="checkbox-input"
              checked={groupSelection.state === "checked"}
              disabled={isCheckboxDisabled}
              aria-label={messages.selectGroup(group.label)}
              {@attach syncIndeterminate(groupSelection.state)}
              onchange={() => handleToggleGroupSelection(group)}
            />
            {#if groupSelection.state === "checked"}
              <span class="checkbox-glyph" aria-hidden="true">{@render icon("checkmark")}</span>
            {:else if groupSelection.state === "indeterminate"}
              <span class="checkbox-glyph" aria-hidden="true">{@render icon("minus")}</span>
            {/if}
          </span>
          <span id={groupLabelId} class={["label", isHeaderActive && "selected"]}>
            {group.label}
          </span>
        </label>
        {#if badgeCount !== undefined}<span class="ds badge">{badgeCount}</span>{/if}
      </div>
    {:else}
      <button
        type="button"
        class="group-header-button"
        disabled={isDisabled}
        aria-expanded={isExpanded}
        aria-controls={groupOptionsId}
        onclick={() => handleToggleGroupExpand(group)}
      >
        <span class={["chevron", !isExpanded && "collapsed"]} aria-hidden="true">
          {@render icon(isExpanded ? "chevron-down" : "chevron-right")}
        </span>
        <span id={groupLabelId} class={["label", isHeaderActive && "selected"]}>
          {group.label}
        </span>
        {#if badgeCount !== undefined}<span class="ds badge">{badgeCount}</span>{/if}
      </button>
    {/if}

    {#if isExpanded}
      <div
        id={groupOptionsId}
        class="group-options"
        role="listbox"
        aria-labelledby={groupLabelId}
        aria-multiselectable={multiple || undefined}
      >
        {#each group.options as option (option.value)}
          {@render optionRow(option, true, isDisabled)}
        {/each}
      </div>
    {/if}
  </fieldset>
{/snippet}

<div
  {...rest}
  {popover}
  hidden={hidden ?? (isInlineHidden || undefined)}
  class={[componentCssClassName, className]}
  {@attach syncPopover}
>
  {#if showSearch}
    <div class="search">
      {#if hasGroups}
        <input
          type="search"
          class="search-input"
          value={searchValue}
          placeholder={messages.searchPlaceholder}
          aria-label={messages.searchLabel}
          aria-controls={resolvedListId}
          oninput={handleSearchInput}
          onkeydown={handleSearchKeyDown}
        />
      {:else}
        <input
          type="search"
          role="combobox"
          class="search-input"
          value={searchValue}
          placeholder={messages.searchPlaceholder}
          aria-label={messages.searchLabel}
          aria-autocomplete="list"
          aria-expanded={!isEmpty}
          aria-controls={isEmpty ? undefined : resolvedListId}
          aria-activedescendant={activeDescendantId}
          oninput={handleSearchInput}
          onkeydown={handleSearchKeyDown}
        />
      {/if}
      <span class="search-icon" aria-hidden="true">{@render icon("search")}</span>
    </div>
  {/if}

  {#if isEmpty}
    <div id={resolvedListId} class="empty" role="status">
      {#if typeof emptyState === "function"}
        {@render emptyState()}
      {:else}
        {emptyState ?? messages.emptyState}
      {/if}
    </div>
  {:else if hasGroups}
    <div id={resolvedListId} class="list">
      {#each groupedSections as section (section.key)}
        {#if section.kind === "group"}
          {@render groupSection(section.group, section.index)}
        {:else}
          <div
            class="ungrouped-options"
            role="listbox"
            aria-label={resolvedListLabel}
            aria-labelledby={listLabelledBy}
            aria-multiselectable={multiple || undefined}
          >
            {#each section.options as option (option.value)}
              {@render optionRow(option, false, false)}
            {/each}
          </div>
        {/if}
      {/each}
    </div>
  {:else}
    <div
      id={resolvedListId}
      class="list"
      role="listbox"
      aria-label={resolvedListLabel}
      aria-labelledby={listLabelledBy}
      aria-multiselectable={multiple || undefined}
    >
      {#each visibleFlatOptions as option (option.value)}
        {@render optionRow(option, false, false)}
      {/each}
    </div>
  {/if}

  {#if showFooter}
    <div class="footer">
      <div class="actions-start">
        <button
          type="button"
          class="action"
          disabled={isSelectAllDisabled}
          onclick={handleSelectAll}
        >
          {messages.selectAll}
        </button>
      </div>
      <div class="actions-end">
        <button
          type="button"
          class="action"
          disabled={isClearDisabled}
          onclick={handleClear}
        >
          {messages.clear}
        </button>
        {#if showReset}
          <button
            type="button"
            class="action"
            disabled={isResetDisabled}
            onclick={handleReset}
          >
            {messages.reset}
          </button>
        {/if}
      </div>
    </div>
  {/if}
</div>

<!-- @component
A combobox popover is the panel that opens below a combobox trigger and shows
the options users can choose from. It holds a scrollable list of options, which
can be grouped into categories, an optional search field, an optional footer
with list actions such as Select all, Clear and Reset, and an empty state when
nothing matches.

`import { ComboboxPopover } from "@canonical/svelte-ds-global-form";`

@implements ds:global.subcomponent.combobox_popover
-->
