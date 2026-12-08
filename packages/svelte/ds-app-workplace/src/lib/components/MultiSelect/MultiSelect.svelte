<script lang="ts">
  import { Button } from "@canonical/svelte-ds-global";
  import { ChevronDownIcon } from "@canonical/svelte-icons";
  import { usePositionArea } from "../../hooks/index.js";
  import type { MultiSelectProps } from "./types.js";
  import "./styles.css";

  let {
    label,
    allLabel,
    searchLabel,
    noMatchesLabel,
    resultCountLabel,
    selectedCountLabel,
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
  const anchorName = `--multi-select-${componentId}`;

  let root = $state<HTMLDivElement>();
  let panel = $state<HTMLDivElement>();
  let search = $state<HTMLInputElement>();
  let query = $state("");
  let open = $state(false);
  // Choices made while open, applied once on close so the page and trigger update together.
  let draft = $state<string[]>();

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

    const inputs = Array.from(panel.querySelectorAll("input"));
    const current = inputs.findIndex((input) => input === event.currentTarget);
    const next = current + (event.key === "ArrowDown" ? 1 : -1);
    event.preventDefault();
    inputs[next]?.focus();
  }

  function handleBeforeToggle(event: ToggleEvent): void {
    open = event.newState === "open";
    if (open) {
      draft = [...selectedValues];
      return;
    }
    const choices = draft;
    draft = undefined;
    query = "";
    if (
      choices &&
      !disabled &&
      !loading &&
      (choices.length !== selectedValues.size ||
        choices.some((value) => !selectedValues.has(value)))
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
    draft = checked
      ? [...draft, value]
      : draft.filter((item) => item !== value);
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
      autocomplete="off"
      onkeydown={handlePanelKeydown}
    />
    {#if visibleOptions.length}
      <div class="options" tabindex="-1">
        {#each visibleOptions as option (option.value)}
          <label class="option">
            <input
              type="checkbox"
              checked={checkedValues.has(option.value)}
              onchange={(event) =>
                toggle(option.value, event.currentTarget.checked)}
              onkeydown={handlePanelKeydown}
            />
            <span>{option.label}</span>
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
  </div>
</div>

<!-- @component
`MultiSelect` is a searchable filter with native checkboxes. Pass the selected
values as `selected` and update them in `onchange`, which fires once when the
panel closes, and only if the selection changed. Filtered-out selections are
preserved. Selected options are listed first. The trigger shows the empty label,
the single choice, or the formatted count. Supply translated labels and a unique
value for each option.

Open the panel with the trigger or Down Arrow. Tab and the arrow keys move
between the search field and the options. Space toggles a focused option without
closing the panel. Tab from the last input applies the selection and moves to
the next control. Shift+Tab from the search field and Escape both apply the
selection and return focus to the trigger. Clicking outside also applies it.

```svelte
<MultiSelect
  label="Discipline"
  allLabel="All"
  searchLabel="Search disciplines"
  noMatchesLabel="No matching disciplines"
  resultCountLabel={(count) => (count === 1 ? "1 result" : `${count} results`)}
  selectedCountLabel={(count) => `${count} selected`}
  options={[{ value: "design", label: "Design" }]}
  {selected}
  onchange={(values) => (selected = values)}
/>
```
-->
