<script lang="ts" generics="Value extends string = string">
  import { untrack } from "svelte";
  import readEditedSelection from "../../utils/readEditedSelection.js";
  import type { Option, OptionGroup, SelectOption } from "../types.js";
  import type { SelectInputProps } from "./types.js";
  import "@canonical/styles-ds-global-form/subcomponent/SelectInput/styles.css";

  const componentCssClassName = "ds input select chrome";

  const isOptionGroup = (
    entry: SelectOption<Value>,
  ): entry is OptionGroup<Option<Value>> => "options" in entry;

  let {
    id,
    class: className,
    style,
    options = [],
    children,
    multiple,
    onchange,
    value = $bindable(),
    ...rest
  }: SelectInputProps<Value> = $props();

  // Captures the initial selection for SSR and native form reset: updating the
  // `selected` attribute on later edits would move `defaultSelected` to the
  // user's choice and defeat `form.reset()`.
  const initialValue = untrack(() => value);

  const matchesValue = (
    current: string | readonly (string | undefined)[] | undefined,
    option: string,
  ) =>
    multiple
      ? Array.isArray(current) && current.includes(option)
      : current === option;

  // Runs as the select hydrates, before the bound value is written into the
  // DOM, so a choice made before hydration is kept.
  const adoptEditedSelection = (select: HTMLSelectElement) => {
    const edited = readEditedSelection(select) as Value[] | undefined;
    if (edited) value = untrack(() => (multiple ? edited : edited.at(0)));
  };

  // A `<select>` rendering a `children` snippet triggers Svelte's
  // customizable-select hydration path, which clears the server DOM in
  // browsers without customizable-select support before attachments run.
  $effect.pre(() => {
    const select = untrack(() =>
      children && id ? document.getElementById(id) : null,
    );
    if (select instanceof HTMLSelectElement) adoptEditedSelection(select);
  });

  // Marks the initial selection on `children` options, which the component does
  // not render itself, so a native form reset returns to it.
  const markInitialOptions = (select: HTMLSelectElement) => {
    if (initialValue === undefined) return;
    for (const option of select.options)
      option.defaultSelected = matchesValue(initialValue, option.value);
  };

  // Writes the bound selection into the select whenever `value` or `options`
  // change. The `selected` attributes only set the initial state: once the user
  // has changed the selection, the browser no longer follows them.
  const writeSelectedOptions = (select: HTMLSelectElement) => {
    void options;
    for (const option of select.options)
      option.selected = matchesValue(value, option.value);
  };

  // Keeps the bound value in sync when the enclosing form resets natively.
  const syncFormReset = (select: HTMLSelectElement) => {
    const form = select.form;
    if (!form) return;
    const handleReset = () => {
      queueMicrotask(() => {
        const defaults = [...select.options]
          .filter((option) => option.defaultSelected)
          .map((option) => option.value as Value);
        value =
          initialValue === undefined
            ? undefined
            : multiple
              ? defaults
              : defaults.at(0);
      });
    };
    form.addEventListener("reset", handleReset);
    return () => form.removeEventListener("reset", handleReset);
  };

  const readSelectedOptions = (
    event: Event & { currentTarget: EventTarget & HTMLSelectElement },
  ) => {
    value = multiple
      ? [...event.currentTarget.selectedOptions].map(
          (option) => option.value as Value,
        )
      : (event.currentTarget.value as Value);
    onchange?.(event);
  };
</script>

<!-- Option attributes are spread so an option's value is written as given.
     Driving both single and multiple selects without `bind:value` keeps an
     unset single select from writing the browser's first option back on mount.
     `children` is branched outside `<select>` so `options`-driven selects keep
     standard `<select>` hydration instead of Svelte's customizable-select path.
     A snippet for the options would take that path too, so they are inline.
     Its `value` selects the option in the server's markup.
     The icon is the markup of the design-system Icon. --><div {style} class={[componentCssClassName, className]}>{#if children}<select {id} class="p" {multiple} {value} {...rest} onchange={readSelectedOptions} {@attach adoptEditedSelection} {@attach markInitialOptions} {@attach writeSelectedOptions} {@attach syncFormReset}>{@render children()}</select>{:else}<select {id} class="p" {multiple} {...rest} onchange={readSelectedOptions} {@attach adoptEditedSelection} {@attach writeSelectedOptions} {@attach syncFormReset}>{#each options as entry (isOptionGroup(entry) ? `group:${entry.label}` : `option:${entry.value}`)}{#if isOptionGroup(entry)}<optgroup label={entry.label} disabled={entry.disabled}>{#each entry.options as option (option.value)}<option {...{ value: option.value, disabled: option.disabled, lang: option.lang, selected: matchesValue(initialValue, option.value) }}>{option.label}</option>{/each}</optgroup>{:else}<option {...{ value: entry.value, disabled: entry.disabled, lang: entry.lang, selected: matchesValue(initialValue, entry.value) }}>{entry.label}</option>{/if}{/each}</select>{/if}{#if !multiple}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon chevron" aria-hidden="true"><use href="/icons/chevron-down.svg#chevron-down"></use></svg>{/if}</div>

<!-- @component
Presentational select. Bind `value` for two-way binding: a string, or a string
array when `multiple`. Accepts flat `Option`s, grouped `OptionGroup`s, or
custom `children`.

`import { SelectInput } from "@canonical/svelte-ds-global-form";`

@implements ds:global.subcomponent.select_input
-->
