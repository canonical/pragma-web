<script lang="ts">
  import { untrack } from "svelte";
  import readEditedSelection from "../../utils/readEditedSelection.js";
  import type { SelectInputProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds input select chrome";

  let {
    id,
    class: className,
    style,
    options,
    multiple,
    onchange,
    value = $bindable(),
    ...rest
  }: SelectInputProps = $props();

  // Captures the initial selection for SSR and native form reset: updating the
  // `selected` attribute on later edits would move `defaultSelected` to the
  // user's choice and defeat `form.reset()`.
  const initialValue = untrack(() => value);

  const matchesValue = (
    current: string | string[] | undefined,
    option: string,
  ) =>
    multiple
      ? Array.isArray(current) && current.includes(option)
      : current === option;

  // Runs as the select hydrates, before the bound value is written into the
  // DOM, so a choice made before hydration is kept.
  const adoptEditedSelection = (select: HTMLSelectElement) => {
    const edited = readEditedSelection(select);
    if (edited) value = untrack(() => (multiple ? edited : edited.at(0)));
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
          .map((option) => option.value);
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
      ? [...event.currentTarget.selectedOptions].map((option) => option.value)
      : event.currentTarget.value;
    onchange?.(event);
  };
</script>

<!-- Option attributes are spread so an option's value is written as given.
     Driving both single and multiple selects without `bind:value` keeps an
     unset single select from writing the browser's first option back on mount. --><select {id} class={[componentCssClassName, className]} {style} {multiple} {...rest} onchange={readSelectedOptions} {@attach adoptEditedSelection} {@attach writeSelectedOptions} {@attach syncFormReset}>{#each options as option (option.value)}<option {...{ value: option.value, disabled: option.disabled, lang: option.lang, selected: matchesValue(initialValue, option.value) }}>{option.label}</option>{/each}</select>

<!-- @component
Presentational select. Bind `value` for two-way binding: a string, or a string
array when `multiple`.

`import { SelectInput } from "@canonical/svelte-ds-global-form";`

@implements ds:global.subcomponent.select_input
-->
