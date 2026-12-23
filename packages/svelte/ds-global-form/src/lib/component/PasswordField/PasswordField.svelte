<script lang="ts">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import Wrapper from "../../common/Wrapper/Wrapper.svelte";
  import { PasswordInput } from "../../subcomponent/PasswordInput/index.js";
  import type { PasswordFieldProps } from "./types.js";

  let { value = $bindable(), ...props }: PasswordFieldProps = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  const { chrome, control } = $derived(owned.split(props));
</script>

<Wrapper {...chrome} onhide={owned.clear}>{#snippet children(controlProps)}<PasswordInput {...controlProps} {...control} required={controlProps.required} name={chrome.name} bind:value={owned.getValue, owned.setValue} />{/snippet}</Wrapper>

<!-- @component
PasswordInput wrapped with field chrome. Collects a secret value, masked by default, with a reveal/mask toggle.

`import { PasswordField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.password_field
-->
