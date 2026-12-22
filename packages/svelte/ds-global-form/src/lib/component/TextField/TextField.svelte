<script lang="ts">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import { TextInput } from "../../subcomponent/TextInput/index.js";
  import type { TextFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: TextFieldProps = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
</script>

<Wrapper {...chrome} onhide={owned.clear}>{#snippet children(controlProps)}<TextInput {...controlProps} {...control} required={controlProps.required} name={chrome.name} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
TextInput wrapped with field chrome (label, description, error) and conditional display.

`import { TextField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.text_field
-->
