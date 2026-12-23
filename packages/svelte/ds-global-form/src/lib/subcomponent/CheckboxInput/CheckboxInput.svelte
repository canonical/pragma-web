<script lang="ts">
  import { isChoiceChecked, toggleChoice } from "../../utils/index.js";
  import type { CheckboxInputProps } from "./types.js";
  import "@canonical/styles-ds-global-form/subcomponent/CheckboxInput/styles.css";

  const componentCssClassName = "ds form-checkbox";

  let {
    id,
    class: className,
    style,
    checked = $bindable(),
    group = $bindable(),
    ...rest
  }: CheckboxInputProps = $props();

  // The value the checkbox posts, and adds to `group` when checked.
  const choice = $derived(String(rest.value ?? "on"));

  // With a `group`, the checkbox is checked while the group holds its value,
  // and checking it adds the value to the group, as Svelte's `bind:group`.
  // Defaulting an unset `checked` to `false` keeps `bind:checked` from writing
  // `false` back to the binding on mount.
  const readChecked = () =>
    group === undefined
      ? (checked ?? false)
      : isChoiceChecked(group, choice, true);
  const writeChecked = (next: boolean) => {
    if (group === undefined) checked = next;
    else group = toggleChoice(group, choice, next, true) as string[];
  };
</script>

<input {id} {style} class={[componentCssClassName, className]} bind:checked={readChecked, writeChecked} {...rest} type="checkbox" />

<!-- @component
Presentational checkbox. Bind `checked` for two-way binding, or bind `group`
to an array shared by several checkboxes, which holds the `value` of each
checked one, as Svelte's `bind:group` does for inputs in one component.

`import { CheckboxInput } from "@canonical/svelte-ds-global-form";`

@implements ds:global.subcomponent.checkbox_input
-->
