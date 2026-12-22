<script lang="ts">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import { DateInput } from "../../subcomponent/DateInput/index.js";
  import type { DateFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: DateFieldProps = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
</script>

<Wrapper {...chrome} onhide={owned.clear}>{#snippet children(controlProps)}<DateInput {...controlProps} {...control} required={controlProps.required} name={chrome.name} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
Date input wrapped with field chrome. Its `min`/`max` constrain the picker and the native validity of the value.

`import { DateField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.date_field
-->
