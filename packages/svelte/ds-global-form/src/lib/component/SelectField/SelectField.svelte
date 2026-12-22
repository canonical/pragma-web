<script lang="ts" generics="Value extends string = string">
  import splitChromeProps from "../../common/splitChromeProps.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import {
    SelectInput,
    type SelectInputProps,
  } from "../../subcomponent/SelectInput/index.js";
  import type { SelectFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: SelectFieldProps<Value> = $props();

  const { chrome, control } = $derived(splitChromeProps(props));
  const selectProps = $derived(control as SelectInputProps<Value>);
</script>

<Wrapper {...chrome} onhide={() => (value = undefined)}>{#snippet children(controlProps)}<SelectInput {...controlProps} {...selectProps} required={controlProps.required} name={chrome.name} bind:value />{/snippet}</Wrapper>

<!-- @component
SelectInput wrapped with field chrome (label, description, error) and conditional display.

`import { SelectField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.select_field
-->
