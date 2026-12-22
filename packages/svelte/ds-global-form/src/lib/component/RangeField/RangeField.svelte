<script lang="ts">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import { RangeControl } from "./common/index.js";
  import type { RangeFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: RangeFieldProps = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
</script>

<Wrapper {...chrome} onhide={owned.clear}>{#snippet children(controlProps)}<RangeControl {...controlProps} {...control} required={controlProps.required} name={chrome.name} sliderLabel={control.sliderLabel ?? (chrome.label ? `${chrome.label} (slider)` : undefined)} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
A numeric field offering both precise entry and a slider for one value. The
number input is the canonical control; the slider is a client-only mirror.

`import { RangeField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.range_field
-->
