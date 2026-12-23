<script lang="ts">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import { NumberInput } from "../../subcomponent/NumberInput/index.js";
  import type { NumberFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: NumberFieldProps = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
</script>

<Wrapper {...chrome} onhide={owned.clear}>{#snippet children(controlProps)}<NumberInput {...controlProps} {...control} required={controlProps.required} name={chrome.name} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
NumberInput wrapped with field chrome. Collects a numeric value with optional min/max/step and prefix/suffix units; the value is `null` while empty.

`import { NumberField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.number_field
-->
