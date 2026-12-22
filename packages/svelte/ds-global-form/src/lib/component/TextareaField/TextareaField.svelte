<script lang="ts">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import { TextareaInput } from "../../subcomponent/TextareaInput/index.js";
  import type { TextareaFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: TextareaFieldProps = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
</script>

<Wrapper {...chrome} onhide={owned.clear}>{#snippet children(controlProps)}<TextareaInput {...controlProps} {...control} required={controlProps.required} name={chrome.name} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
TextareaInput wrapped with field chrome (label, description, error) and conditional display.

`import { TextareaField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.textarea_field
-->
