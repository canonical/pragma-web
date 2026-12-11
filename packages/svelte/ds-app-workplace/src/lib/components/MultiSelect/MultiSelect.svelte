<script lang="ts">
  import { Button } from "@canonical/svelte-ds-global";
  import { ChevronDownIcon } from "@canonical/svelte-icons";
  import { usePositionArea } from "../../hooks/index.js";
  import { Button as ClearButton } from "../Button/index.js";
  import type { MultiSelectProps } from "./types.js";
  import "./styles.css";

  let {
    label,
    allLabel = "All",
    searchLabel = "Search options",
    clearLabel = "Clear selection",
    selectionClearedLabel = "Selection cleared.",
    keyboardInstructions = "When options are available, press Tab to reach them. In the list, use Up and Down to navigate and Space to select or deselect.",
    noMatchesLabel = "No matching options",
    resultCountLabel = (count) =>
      count === 1 ? "1 result" : `${count} results`,
    selectedCountLabel = (count) => `${count} selected`,
    optionCountLabel = (count) =>
      count === 1 ? "1 item" : `${count.toLocaleString()} items`,
    options,
    selected,
    onchange,
    class: className,
    importance = "tertiary",
    disabled,
    loading,
    onkeydown,
    ...rest
  }: MultiSelectProps = $props();

  const componentId = $props.id();
  const labelId = `${componentId}-label`;
  const summaryId = `${componentId}-summary`;
  const panelId = `${componentId}-panel`;
  const instructionsId = `${componentId}-instructions`;
  const anchorName = `--multi-select-${componentId}`;

  let root = $state<HTMLDivElement>();
  let panel = $state<HTMLDivElement>();
  let search = $state<HTMLInputElement>();
  let query = $state("");
  let focusedValue = $state<string>();
  let open = $state(false);
  let selectionCleared = $state(false);
  // Choices made while open, applied once on close so the page and trigger update together.
  let draft = $state<string[]>();
  let selectionAtOpen: ReadonlySet<string> = new Set();

  const { triggerAttachment, targetAttachment, targetStyle } = usePositionArea(
    () => "block-end span-inline-end",
    () => open,
    () => "flip-block, flip-inline, flip-inline flip-block",
  );

  const selectedValues = $derived(new Set(selected));
  const checkedValues = $derived(new Set(draft ?? selected));
  const status = $derived.by(() => {
    if (!visibleOptions.length) return noMatchesLabel;
    return query.trim() ? resultCountLabel(visibleOptions.length) : "";
  });

  const summary = $derived.by(() => {
    const count = selectedValues.size;
    if (count === 0) return allLabel;
    if (count > 1) return selectedCountLabel(count);
    const [value] = selected;
    return (
      options.find((option) => option.value === value)?.label ||
      value ||
      selectedCountLabel(1)
    );
  });
  const orderedOptions = $derived([
    ...options.filter((option) => selectedValues.has(option.value)),
    ...options.filter((option) => !selectedValues.has(option.value)),
  ]);
  const visibleOptions = $derived.by(() => {
    const text = query.trim().toLocaleLowerCase();
    return text
      ? orderedOptions.filter((option) =>
          option.label.toLocaleLowerCase().includes(text),
        )
      : orderedOptions;
  });
  const tabStop = $derived(
    visibleOptions.some((option) => option.value === focusedValue)
      ? focusedValue
      : visibleOptions[0]?.value,
  );

  function close(restoreFocus = false): void {
    panel?.hidePopover();
    if (restoreFocus) root?.querySelector("button")?.focus();
  }

  function handleTriggerKeydown(
    event: KeyboardEvent & { currentTarget: HTMLButtonElement },
  ): void {
    onkeydown?.(event);
    if (
      disabled ||
      loading ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.key !== "ArrowDown"
    )
      return;
    event.preventDefault();
    panel?.showPopover();
    search?.focus();
  }

  function handlePanelKeydown(event: KeyboardEvent): void {
    if (
      event.key === "Tab" &&
      event.shiftKey &&
      event.currentTarget === search
    ) {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      (event.key !== "ArrowDown" && event.key !== "ArrowUp") ||
      !panel
    )
      return;

    const controls = Array.from(
      panel.querySelectorAll<HTMLElement>("input, button"),
    );
    const current = controls.findIndex(
      (control) => control === event.currentTarget,
    );
    const next = current + (event.key === "ArrowDown" ? 1 : -1);
    event.preventDefault();
    controls[next]?.focus();
  }

  function matchesSelection(
    choices: readonly string[],
    selection: ReadonlySet<string>,
  ): boolean {
    return (
      choices.length === selection.size &&
      choices.every((value) => selection.has(value))
    );
  }

  function handleBeforeToggle(event: ToggleEvent): void {
    open = event.newState === "open";
    if (open) {
      focusedValue = undefined;
      selectionAtOpen = selectedValues;
      draft = [...selectionAtOpen];
      return;
    }
    const choices = draft;
    draft = undefined;
    selectionCleared = false;
    query = "";
    if (
      choices &&
      !disabled &&
      !loading &&
      !matchesSelection(choices, selectionAtOpen) &&
      !matchesSelection(choices, selectedValues)
    )
      onchange(choices);
  }

  function handleToggle(event: ToggleEvent): void {
    if (
      event.newState === "open" &&
      panel &&
      !panel.contains(panel.ownerDocument.activeElement)
    )
      search?.focus();
  }

  function handleFocusout(event: FocusEvent): void {
    if (!open) return;
    const next = event.relatedTarget;
    if (next instanceof Node) {
      if (!root?.contains(next)) close();
      return;
    }
    // Firefox can report no related target when Tab leaves the panel; check where focus landed.
    setTimeout(() => {
      const active = root?.ownerDocument.activeElement;
      if (open && active && !root?.contains(active)) close();
    });
  }

  function toggle(value: string, checked: boolean): void {
    if (!draft || disabled || loading) return;
    selectionCleared = false;
    draft = checked
      ? [...draft, value]
      : draft.filter((item) => item !== value);
  }

  function clearSelection(): void {
    search?.focus();
    draft = [];
    selectionCleared = true;
  }

  $effect(() => {
    if (disabled || loading) close();
  });
</script>

<div bind:this={root} class="ds multi-select" dir={rest.dir} onfocusout={handleFocusout}>
  <span id={labelId} class="field-label">{label}</span>
  <Button
    {...rest}
    class={["trigger", className]}
    type="button"
    {importance}
    {disabled}
    {loading}
    aria-labelledby="{labelId} {summaryId}"
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-controls={panelId}
    popovertarget={panelId}
    style={[rest.style, `anchor-name: ${anchorName}`].filter(Boolean).join("; ")}
    onkeydown={handleTriggerKeydown}
    {@attach triggerAttachment}
  >
    <span class="trigger-content">
      <span id={summaryId} class="trigger-label">{summary}</span>
      <ChevronDownIcon class="chevron" aria-hidden="true" />
    </span>
  </Button>
  <div
    bind:this={panel}
    id={panelId}
    class="panel"
    role="dialog"
    aria-labelledby={labelId}
    aria-describedby={instructionsId}
    tabindex="-1"
    popover="auto"
    style={targetStyle()}
    style:position-anchor={anchorName}
    onbeforetoggle={handleBeforeToggle}
    ontoggle={handleToggle}
    {@attach targetAttachment}
  >
    <input
      bind:this={search}
      bind:value={query}
      type="search"
      class="search"
      aria-label={searchLabel}
      placeholder={searchLabel}
      autocomplete="off"
      onkeydown={handlePanelKeydown}
    />
    <span id={instructionsId} hidden>{keyboardInstructions}</span>
    {#if visibleOptions.length}
      <div class="options" role="group" aria-labelledby={labelId} tabindex="-1">
        {#each visibleOptions as option, index (option.value)}
          {@const countId = option.count !== undefined ? `${componentId}-count-${index}` : undefined}
          <label class="option">
            <input
              type="checkbox"
              aria-describedby={countId}
              checked={checkedValues.has(option.value)}
              tabindex={option.value === tabStop ? 0 : -1}
              onfocus={() => (focusedValue = option.value)}
              onchange={(event) => toggle(option.value, event.currentTarget.checked)}
              onkeydown={handlePanelKeydown}
            />
            <span>{option.label}</span>
            {#if option.count !== undefined}
              <span class="count" aria-hidden="true">{option.count.toLocaleString()}</span>
              <span id={countId} hidden>{optionCountLabel(option.count)}</span>
            {/if}
          </label>
        {/each}
      </div>
    {/if}
    <div
      role="status"
      class={["status", visibleOptions.length > 0 && "visually-hidden"]}
    >
      {status}
    </div>
    <div aria-live="polite" class="visually-hidden">{selectionCleared ? selectionClearedLabel : ""}</div>
    {#if checkedValues.size > 0}
      <div class="footer">
        <ClearButton
          type="button"
          importance="tertiary"
          variant="link"
          onclick={clearSelection}
          onkeydown={handlePanelKeydown}
        >{clearLabel}</ClearButton>
      </div>
    {/if}
  </div>
</div>

<!-- @component
`MultiSelect` is a searchable filter with native checkboxes. Pass the selected
values as `selected` and update them in `onchange`, which fires once when the
panel closes, and only if the draft differs from both the opening selection
and the consumer's current value. Closing without edits preserves external
selection updates. Filtered-out selections are
preserved. Selected options are listed first. The trigger shows the empty label,
the single choice, or the formatted count. Only `label`, `options`, `selected`
and `onchange` are required. The other labels default to English and can be
overridden. Supply a unique value for each option. An option's `count`, when supplied, appears beside its
label. A count of zero is displayed and does not hide the option. Use
`optionCountLabel` to translate the count description (for example, "42 items").

Open the panel with the trigger or Down Arrow. Tab moves between the search
field, the list (one tab stop), and Clear selection when available. Up and Down
move focus between options without selecting them. Space toggles a focused option without
closing the panel. Clear selection removes even filtered-out choices and returns
focus to the search field without changing the search. Tab from the last control applies the selection and moves to
the next control. Shift+Tab from the search field and Escape both apply the
selection and return focus to the trigger. Clicking outside also applies it.

```svelte
<MultiSelect
  label="Discipline"
  options={[{ value: "design", label: "Design" }]}
  {selected}
  onchange={(values) => (selected = values)}
/>
```
-->
