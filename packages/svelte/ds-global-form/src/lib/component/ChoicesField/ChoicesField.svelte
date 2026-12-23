<script lang="ts" generics="Value extends string = string">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import Choices from "./Choices.svelte";
  import type { ChoicesFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: ChoicesFieldProps<Value> = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
</script>

<!-- The label is rendered as plain text, as each option carries its own
     label; the group is named by it through `aria-labelledby`. --><Wrapper {...chrome} onhide={owned.clear} mockLabel>{#snippet children(controlProps)}<Choices {...controlProps} {...control} required={controlProps.required} name={chrome.name} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
Choices wrapped with field chrome. The label is rendered as plain text, as each
option carries its own label; the group is named by it through
`aria-labelledby`. Bind `value` for two-way binding.

`import { ChoicesField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.choices_field
-->
