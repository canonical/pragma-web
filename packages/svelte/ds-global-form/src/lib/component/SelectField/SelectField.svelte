<script lang="ts" generics="Value extends string = string">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import {
    SelectInput,
    type SelectInputProps,
  } from "../../subcomponent/SelectInput/index.js";
  import type { SelectFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: SelectFieldProps<Value> = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
  const selectProps = $derived(control as SelectInputProps<Value>);
</script>

<Wrapper {...chrome} onhide={owned.clear}>{#snippet children(controlProps)}<SelectInput {...controlProps} {...selectProps} required={controlProps.required} name={chrome.name} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
SelectInput wrapped with field chrome (label, description, error) and conditional display.

`import { SelectField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.select_field
-->
