<script lang="ts">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import { DateTimeInput } from "../../subcomponent/DateTimeInput/index.js";
  import type { DateTimeFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: DateTimeFieldProps = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
</script>

<Wrapper {...chrome} onhide={owned.clear}
  descriptionPosition={chrome.descriptionPosition ?? "trailing"}>{#snippet children(controlProps)}<DateTimeInput {...controlProps} {...control} required={controlProps.required} name={chrome.name} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
DateTime input wrapped with field chrome. Helper text (description) sits under the input by default.

`import { DateTimeField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.date_time_field
-->
