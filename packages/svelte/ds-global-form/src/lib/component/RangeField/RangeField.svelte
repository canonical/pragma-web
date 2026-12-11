<script lang="ts">
  import splitChromeProps from "../../common/splitChromeProps.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import { RangeControl } from "./common/index.js";
  import type { RangeFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: RangeFieldProps = $props();

  const { chrome, control } = $derived(splitChromeProps(props));
</script>

<Wrapper {...chrome} onhide={() => (value = undefined)}>{#snippet children(controlProps)}<RangeControl {...controlProps} {...control} name={chrome.name} bind:value />{/snippet}</Wrapper>

<!-- @component
A numeric field offering both precise entry and a slider for one value. The
number input is the canonical control; the slider is a client-only mirror.
It always has a value, so it is never required: without a bound value it
writes its default (`defaultValue`, else the midpoint of `min` and `max` on the
nearest step) to the binding, and a form reset restores that default.

`import { RangeField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.range_field
-->
