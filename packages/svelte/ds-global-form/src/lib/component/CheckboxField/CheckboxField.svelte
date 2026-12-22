<script lang="ts">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
  import ToggleWrapper from "../../common/Wrapper/ToggleWrapper.svelte";
  import { CheckboxInput } from "../../subcomponent/CheckboxInput/index.js";
  import { toggleChoice } from "../../utils/index.js";
  import type { CheckboxFieldProps } from "./types.js";

  let {
    value = $bindable(),
    group = $bindable(),
    controlValue,
    ...props
  }: CheckboxFieldProps = $props();

  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
    () => value !== undefined || group !== undefined,
  );
  const { chrome, control } = $derived(owned.split(props));

  // Owned checkboxes that share a name and give a `controlValue` hold an
  // array of the checked ones' values, as react-hook-form's checkboxes do.
  // `bind:group` takes no function binding, so it binds to an accessor.
  const isOwnedGroup = $derived(
    owned.valueOwner !== undefined && controlValue !== undefined,
  );
  const ownedGroup = {
    get current(): string[] {
      const current: unknown = owned.getValue();
      return Array.isArray(current) ? current : [];
    },
    set current(next: string[]) {
      owned.setValue(next as never);
    },
  };

  /** Drops the field's value, and its choice from the group, when it hides. */
  function hide(): void {
    if (isOwnedGroup) {
      ownedGroup.current = toggleChoice(
        ownedGroup.current,
        controlValue as string,
        false,
        true,
      ) as string[];
      return;
    }
    owned.clear();
    const choice = controlValue ?? "on";
    if (group?.includes(choice))
      group = toggleChoice(group, choice, false, true) as string[];
  }
</script>

<ToggleWrapper {...chrome} onhide={hide}>{#snippet children(controlProps)}{#if isOwnedGroup}<CheckboxInput {...controlProps} {...control} name={chrome.name} value={controlValue} bind:group={ownedGroup.current} />{:else}<CheckboxInput {...controlProps} {...control} name={chrome.name} value={controlValue} bind:checked={owned.getValue, owned.setValue} bind:group />{/if}{/snippet}</ToggleWrapper>

<!-- @component
CheckboxInput wrapped with the toggle field chrome (inline label, optional heading, description, error) and conditional display. Requires at least one of `label`/`controlLabel`. Bind `value` to the checked state, or bind `group` to an array shared by several checkboxes, which holds the `controlValue` of each checked one.

`import { CheckboxField } from "@canonical/svelte-ds-global-form";`

@implements ds:global.component.checkbox_field
-->
