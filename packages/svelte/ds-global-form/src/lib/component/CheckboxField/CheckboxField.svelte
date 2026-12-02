<script lang="ts">
  import splitChromeProps from "../../common/splitChromeProps.js";
  import ToggleWrapper from "../../common/Wrapper/ToggleWrapper.svelte";
  import { CheckboxInput } from "../../subcomponent/CheckboxInput/index.js";
  import toggleChoice from "../../utils/toggleChoice.js";
  import type { CheckboxFieldProps } from "./types.js";

  let {
    value = $bindable(),
    group = $bindable(),
    controlValue,
    ...props
  }: CheckboxFieldProps = $props();

  const { chrome, control } = $derived(splitChromeProps(props));

  /** Drops the field's value, and its choice from the group, when it hides. */
  function hide(): void {
    value = undefined;
    if (group !== undefined)
      group = toggleChoice(
        group,
        controlValue ?? "on",
        false,
        true,
      ) as string[];
  }
</script>

<ToggleWrapper {...chrome} onhide={hide}>{#snippet children(controlProps)}<CheckboxInput {...controlProps} {...control} name={chrome.name} value={controlValue} bind:checked={value} bind:group />{/snippet}</ToggleWrapper>

<!-- @component
CheckboxInput wrapped with the toggle field chrome (inline label, optional heading, description, error) and conditional display. Requires at least one of `label`/`controlLabel`. Bind `value` to the checked state, or bind `group` to an array shared by several checkboxes, which holds the `controlValue` of each checked one.

`import { CheckboxField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.checkbox_field
-->
