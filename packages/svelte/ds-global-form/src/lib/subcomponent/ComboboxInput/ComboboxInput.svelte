<script lang="ts" generics="Value extends string = string">
  import { humanizeNumber, pluralize } from "@canonical/ds-utils";
  import {
    type ComboboxOption,
    ComboboxPopover,
    filterComboboxItems,
    flattenComboboxOptions,
    getComboboxOptionId,
    isComboboxOptionGroup,
  } from "../ComboboxPopover/index.js";
  import { toggleOptionSelection } from "../ComboboxPopover/utils/comboboxItems.js";
  import { DEFAULT_COMBOBOX_INPUT_MESSAGES, PAGE_STEP } from "./constants.js";
  import type { ComboboxInputProps } from "./types.js";
  import "@canonical/styles-ds-global-form/subcomponent/ComboboxInput/styles.css";

  const componentCssClassName = "ds combobox-input";

  const buildAnchorName = (uid: string): string =>
    `--combobox-${uid.replace(/[^a-zA-Z0-9-]/g, "")}`;

  let {
    id,
    class: className,
    style,
    name,
    options,
    value = $bindable(undefined),
    onchange,
    onclick,
    onblur,
    onfocus,
    onkeydown,
    multiple = false,
    disabled = false,
    readonly: readOnly = false,
    required: _required,
    placeholder,
    filterOption,
    resolveOptionLabel,
    showGroupCounts = false,
    showFooter = false,
    initialSelectedValues,
    onreset,
    emptyState,
    messages: messageOverrides,
    rootPath = "/icons",
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    ...restInputProps
  }: ComboboxInputProps<Value> = $props();

  const generatedId = $props.id();
  const inputId = $derived(id ?? `${generatedId}-input`);
  const listId = `${generatedId}-list`;
  const anchorName = buildAnchorName(generatedId);
  const messages = $derived({
    ...DEFAULT_COMBOBOX_INPUT_MESSAGES,
    ...messageOverrides,
  });

  let rootEl = $state<HTMLDivElement | undefined>(undefined);
  let inputEl = $state<HTMLInputElement | undefined>(undefined);
  const chipEls = new Map<Value, HTMLButtonElement>();
  let pendingFocusChipIndex: number | null = null;

  const selectedValues = $derived.by((): Value[] => {
    if (value === undefined) {
      return [];
    }
    if (typeof value === "string") {
      return value === "" ? [] : [value];
    }
    const values = value.filter((entry) => entry !== undefined);
    return multiple ? [...new Set(values)] : values.slice(0, 1);
  });

  const flatOptions = $derived(flattenComboboxOptions(options));
  const optionByValue = $derived.by(() => {
    const map = new Map<Value, ComboboxOption<Value>>();
    for (const option of flatOptions) {
      map.set(option.value, option);
    }
    return map;
  });

  const getOptionLabel = (val: Value): string =>
    optionByValue.get(val)?.label ?? resolveOptionLabel?.(val) ?? val;

  const selectedSingleLabel = $derived(
    selectedValues[0] !== undefined ? getOptionLabel(selectedValues[0]) : "",
  );

  let isOpen = $state(false);
  let isFocused = $state(false);
  let isTyping = $state(false);
  let typedText = $state("");
  let highlightedValue = $state<string | undefined>(undefined);
  let activeChipIndex = $state(-1);

  const inputValue = $derived(
    multiple ? typedText : isTyping ? typedText : selectedSingleLabel,
  );
  const filterQuery = $derived(
    multiple ? typedText : isTyping ? typedText : "",
  );
  const filteredItems = $derived(
    filterComboboxItems(options, filterQuery, filterOption),
  );
  const filteredFlatOptions = $derived(flattenComboboxOptions(filteredItems));
  const navigableOptions = $derived(
    filteredFlatOptions.filter((option) => !option.disabled),
  );
  const hasGroups = $derived(filteredItems.some(isComboboxOptionGroup));

  const registerChipEl = (val: Value) => (node: HTMLButtonElement) => {
    chipEls.set(val, node);
    return () => {
      chipEls.delete(val);
    };
  };

  // Restore focus after a chip is removed via keyboard or focused click.
  $effect(() => {
    const values = selectedValues;
    const targetIndex = pendingFocusChipIndex;
    if (targetIndex === null) {
      return;
    }
    pendingFocusChipIndex = null;
    if (values.length === 0) {
      activeChipIndex = -1;
      inputEl?.focus();
      return;
    }
    const clampedIndex = Math.min(targetIndex, values.length - 1);
    activeChipIndex = clampedIndex;
    chipEls.get(values[clampedIndex])?.focus();
  });

  const commitValues = (nextValues: Value[]) => {
    const emitted = multiple ? nextValues : nextValues[0];
    value = emitted;
    onchange?.(emitted);
  };

  const closePopover = () => {
    isOpen = false;
    highlightedValue = undefined;
    if (!multiple) {
      isTyping = false;
      typedText = "";
    }
  };

  // Close the popover when clicking outside the combobox root.
  $effect(() => {
    if (!isOpen) {
      return;
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootEl?.contains(event.target as Node)) {
        closePopover();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  });

  const handleOptionSelect = () => {
    if (disabled || readOnly) {
      return;
    }
    if (multiple) {
      typedText = "";
    } else {
      isOpen = false;
      highlightedValue = undefined;
      isTyping = false;
      typedText = "";
    }
  };

  const handleSelectedValuesChange = (nextValues: Value[]) => {
    if (disabled || readOnly) {
      return;
    }
    commitValues(nextValues);
  };

  const removeChipAt = (
    index: number,
    focusFallback: "next" | "previous" | "none",
  ) => {
    if (disabled || readOnly) {
      return;
    }
    const nextValues = selectedValues.filter((_, i) => i !== index);
    if (focusFallback !== "none") {
      if (nextValues.length === 0) {
        pendingFocusChipIndex = 0;
      } else if (focusFallback === "previous") {
        pendingFocusChipIndex = Math.max(0, index - 1);
      } else {
        pendingFocusChipIndex = Math.min(index, nextValues.length - 1);
      }
    }
    commitValues(nextValues);
  };

  const handleInputChange = (
    event: Event & { currentTarget: HTMLInputElement },
  ) => {
    if (disabled || readOnly) {
      return;
    }
    typedText = event.currentTarget.value;
    isTyping = true;
    isOpen = true;
    highlightedValue = undefined;
    activeChipIndex = -1;
  };

  const handleInputFocus = (
    event: FocusEvent & { currentTarget: HTMLInputElement },
  ) => {
    isFocused = true;
    activeChipIndex = -1;
    onfocus?.(event);
  };

  const handleRootFocusOut = (
    event: FocusEvent & { currentTarget: HTMLDivElement },
  ) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    isFocused = false;
    activeChipIndex = -1;
    closePopover();
    onblur?.(
      event as unknown as FocusEvent & {
        currentTarget: EventTarget & HTMLInputElement;
      },
    );
  };

  const handleTriggerMouseDown = (event: MouseEvent) => {
    if (disabled || readOnly) {
      return;
    }
    const target = event.target as HTMLElement;
    if (target === inputEl || target.closest(".ds.chip")) {
      return;
    }
    event.preventDefault();
    inputEl?.focus();
    if (isOpen) {
      highlightedValue = undefined;
      isOpen = false;
    } else {
      isOpen = true;
    }
  };

  const handleInputClick = (
    event: MouseEvent & { currentTarget: HTMLInputElement },
  ) => {
    onclick?.(event);
    if (!event.defaultPrevented && !disabled && !readOnly) {
      isOpen = true;
    }
  };

  const handleInputKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLInputElement },
  ) => {
    onkeydown?.(event);
    if (event.defaultPrevented || disabled || readOnly) {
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
      if (!isOpen) {
        isOpen = true;
        highlightedValue = navigableOptions[0]?.value;
        return;
      }
      if (navigableOptions.length > 0) {
        const nextIndex =
          currentIndex < navigableOptions.length - 1 ? currentIndex + 1 : 0;
        highlightedValue = navigableOptions[nextIndex].value;
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        isOpen = true;
        highlightedValue = navigableOptions[navigableOptions.length - 1]?.value;
        return;
      }
      if (navigableOptions.length > 0) {
        const nextIndex =
          currentIndex > 0 ? currentIndex - 1 : navigableOptions.length - 1;
        highlightedValue = navigableOptions[nextIndex].value;
      }
      return;
    }

    if (event.key === "Home" && isOpen) {
      event.preventDefault();
      highlightedValue = navigableOptions[0]?.value;
      return;
    }

    if (event.key === "End" && isOpen) {
      event.preventDefault();
      highlightedValue = navigableOptions[navigableOptions.length - 1]?.value;
      return;
    }

    if (event.key === "PageDown" && isOpen) {
      event.preventDefault();
      if (navigableOptions.length > 0) {
        const base = Math.max(currentIndex, 0);
        const nextIndex = Math.min(
          base + PAGE_STEP,
          navigableOptions.length - 1,
        );
        highlightedValue = navigableOptions[nextIndex].value;
      }
      return;
    }

    if (event.key === "PageUp" && isOpen) {
      event.preventDefault();
      if (navigableOptions.length > 0) {
        const base = Math.max(currentIndex, 0);
        const nextIndex = Math.max(base - PAGE_STEP, 0);
        highlightedValue = navigableOptions[nextIndex].value;
      }
      return;
    }

    if (event.key === "Enter" && isOpen && currentIndex >= 0) {
      event.preventDefault();
      const option = navigableOptions[currentIndex];
      handleOptionSelect();
      commitValues(
        toggleOptionSelection(selectedValues, option.value, multiple),
      );
      return;
    }

    if (event.key === "Escape") {
      if (isOpen) {
        event.preventDefault();
        closePopover();
        return;
      }
      if (multiple) {
        if (typedText !== "") {
          event.preventDefault();
          typedText = "";
          isTyping = false;
        }
      } else if (typedText !== "" || selectedValues.length > 0) {
        event.preventDefault();
        typedText = "";
        isTyping = false;
        commitValues([]);
      }
      return;
    }

    if (multiple && selectedValues.length > 0) {
      const atStart =
        event.currentTarget.selectionStart === 0 &&
        event.currentTarget.selectionEnd === 0;
      if (event.key === "ArrowLeft" && atStart) {
        event.preventDefault();
        const lastIndex = selectedValues.length - 1;
        activeChipIndex = lastIndex;
        chipEls.get(selectedValues[lastIndex])?.focus();
      } else if (event.key === "Backspace" && typedText === "") {
        event.preventDefault();
        removeChipAt(selectedValues.length - 1, "none");
      }
    }
  };

  const handleChipKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      const prevIndex = Math.max(0, index - 1);
      activeChipIndex = prevIndex;
      chipEls.get(selectedValues[prevIndex])?.focus();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (index < selectedValues.length - 1) {
        const nextIndex = index + 1;
        activeChipIndex = nextIndex;
        chipEls.get(selectedValues[nextIndex])?.focus();
      } else {
        activeChipIndex = -1;
        inputEl?.focus();
      }
    } else if (event.key === "Backspace") {
      event.preventDefault();
      removeChipAt(index, "previous");
    } else if (event.key === "Delete") {
      event.preventDefault();
      removeChipAt(index, "next");
    }
  };

  const handleRootKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && isOpen && event.target !== inputEl) {
      event.preventDefault();
      closePopover();
      inputEl?.focus();
    }
  };

  const activeDescendantId = $derived(
    isOpen &&
      highlightedValue !== undefined &&
      navigableOptions.some((option) => option.value === highlightedValue)
      ? getComboboxOptionId(listId, highlightedValue)
      : "",
  );

  const isEntryCollapsed = $derived(
    multiple &&
      selectedValues.length > 0 &&
      !isFocused &&
      !isOpen &&
      typedText === "",
  );

  // Inline .ds.chip, .ds.badge, and .ds.icon markup is used while Svelte Chip
  // and Icon are not yet on main and @canonical/svelte-ds-global is not a
  // runtime dependency of @canonical/svelte-ds-global-form. Adopt Chip, Badge,
  // and Icon from @canonical/svelte-ds-global once they land on main and the
  // runtime dependency is added.
  const badgeDisplay = $derived.by(() => {
    const count = selectedValues.length;
    const displayValue = humanizeNumber(count, {
      overflowIndicator: "+",
    }).displayValue;
    return {
      displayValue,
      title: `${displayValue} ${pluralize(count)}`,
    };
  });
</script>

{#snippet icon(iconName: string)}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon" aria-hidden="true"><use href={`${rootPath}/${iconName}.svg#${iconName}`}></use></svg>{/snippet}

<!-- Container delegates Escape from popover buttons and detects focus leaving the composite control. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div bind:this={rootEl} {style} data-open={isOpen || undefined} class={[componentCssClassName, className]} onfocusout={handleRootFocusOut} onkeydown={handleRootKeyDown}><!-- Clicking padding or the suffix focuses the text input and toggles the popover. --><!-- svelte-ignore a11y_no_static_element_interactions --><div class="trigger" style={`anchor-name: ${anchorName}`} onmousedown={handleTriggerMouseDown}><div class="content">{#if multiple}{#each selectedValues as val, index (val)}{@const label = getOptionLabel(val)}{#if readOnly}<span class="ds chip information selection-chip"><span class="value">{label}</span></span>{:else}<button type="button" class="ds chip information selection-chip" {disabled} tabindex={activeChipIndex === index ? 0 : -1} aria-label={messages.removeChip(label)} {@attach registerChipEl(val)} onkeydown={(event) => handleChipKeyDown(event, index)} onclick={(event) => { const wasFocused = event.currentTarget === document.activeElement; removeChipAt(index, wasFocused ? "next" : "none"); }}><span class="value">{label}</span></button>{/if}{/each}{/if}<input {...restInputProps} bind:this={inputEl} id={inputId} type="text" role="combobox" autocomplete="off" {disabled} readonly={readOnly} placeholder={multiple && selectedValues.length > 0 ? undefined : placeholder} value={inputValue} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} aria-autocomplete="list" aria-expanded={isOpen} aria-controls={listId} aria-activedescendant={hasGroups ? undefined : activeDescendantId} class={["entry", isEntryCollapsed && "collapsed"]} onclick={handleInputClick} oninput={handleInputChange} onfocus={handleInputFocus} onkeydown={handleInputKeyDown} /></div><span class="suffix" aria-hidden="true">{#if readOnly}{@render icon("locked")}{:else if multiple && selectedValues.length > 0}<span title={badgeDisplay.title} class="ds badge">{badgeDisplay.displayValue}</span>{:else}{@render icon(isOpen ? "chevron-up" : "chevron-down")}{/if}</span></div><ComboboxPopover popover="manual" open={isOpen} items={filteredItems} {multiple} {selectedValues} onselectedvalueschange={handleSelectedValuesChange} onoptionselect={handleOptionSelect} {listId} listLabel={ariaLabel} listLabelledBy={ariaLabelledBy} highlightedValue={isOpen ? highlightedValue : undefined} showSearch={false} {showGroupCounts} {showFooter} {initialSelectedValues} {onreset} {emptyState} {messages} {rootPath} style={`position-anchor: ${anchorName}`} />{#if name}{#each selectedValues as postedValue (postedValue)}<input type="hidden" {name} value={postedValue} {disabled} />{/each}{/if}</div>

<!-- @component
The combobox input is the type-to-filter part of a combobox field. It pairs a
trigger, where users type and see their chosen values as removable chips, with
a popover list they filter and pick from. It is placed inside the combobox
field and is not used on its own.

`import { ComboboxInput } from "@canonical/svelte-ds-global-form";`

@implements ds:global.subcomponent.combobox_input
-->
