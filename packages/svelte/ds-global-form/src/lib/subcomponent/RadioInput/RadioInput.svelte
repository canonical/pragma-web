<script lang="ts">
  import { untrack } from "svelte";
  import type { RadioInputProps } from "./types.js";
  import "@canonical/styles-ds-global-form/subcomponent/RadioInput/styles.css";

  const componentCssClassName = "ds form-radio";

  let {
    id,
    class: className,
    style,
    checked = $bindable(),
    group = $bindable(),
    onchange,
    ...rest
  }: RadioInputProps = $props();

  // The value the radio posts, and sets `group` to when selected.
  const choice = $derived(String(rest.value ?? "on"));
  // With a `group`, the radio is selected while the group holds its value.
  const isSelected = $derived(group === undefined ? checked : group === choice);

  // Keeps a selection made before hydration: a pre-effect runs once, in the
  // browser, before the `checked` property below is written to the
  // server-rendered input.
  $effect.pre(() => {
    untrack(() => {
      const inputElement = id ? document.getElementById(id) : null;
      if (
        inputElement instanceof HTMLInputElement &&
        inputElement.checked !== inputElement.defaultChecked
      )
        select(inputElement.checked);
    });
  });

  /** Records the radio's selection, and sets the group to it when selected. */
  function select(isChecked: boolean): void {
    checked = isChecked;
    if (group !== undefined && isChecked) group = choice;
  }

  // A radio is unchecked silently when a sibling is chosen. A group changed
  // away and back before the page updates leaves `isSelected` as it was, so
  // the `checked` attribute is not written again: every write to the group
  // writes the property.
  const syncChecked = (inputElement: HTMLInputElement) => {
    void group;
    inputElement.checked = untrack(() => isSelected === true);
  };

  // A radio is checked by its own change event, but unchecked silently when a
  // sibling is chosen, so `checked` reports selection rather than tracking it.
  const handleChange = (event: Event & { currentTarget: HTMLInputElement }) => {
    select(event.currentTarget.checked);
    onchange?.(event);
  };
</script>

<!-- `type` follows the spread, so it cannot change the radio contract. --><input
  {id}
  {style}
  class={[componentCssClassName, className]}
  checked={isSelected}
  onchange={handleChange}
  {@attach syncChecked}
  {...rest}
  type="radio"
/>

<!-- @component
Presentational radio: the atomic single-select indicator, with no label of its
own. Bind `checked` to learn when it is selected, or bind `group` to a string
shared by several radios, which holds the `value` of the selected one, as
Svelte's `bind:group` does for inputs in one component.

`import { RadioInput } from "@canonical/svelte-ds-global-form";`

@implements ds:global.subcomponent.radio_input
-->
