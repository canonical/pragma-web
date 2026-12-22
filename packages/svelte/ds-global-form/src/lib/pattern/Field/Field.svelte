<script lang="ts" generics="Extra extends Record<string, unknown> = Record<string, never>, Value = unknown, OptionValue extends string = string">
  import { untrack } from "svelte";
  import { ColorField } from "../../_work_in_progress/component/ColorField/index.js";
  import { RatingField } from "../../_work_in_progress/component/RatingField/index.js";
  import { CheckboxField } from "../../component/CheckboxField/index.js";
  import { ChoicesField } from "../../component/ChoicesField/index.js";
  import { ComboboxField } from "../../component/ComboboxField/index.js";
  import { DateField } from "../../component/DateField/index.js";
  import { DateTimeField } from "../../component/DateTimeField/index.js";
  import { FileUploadField } from "../../component/FileUploadField/index.js";
  import { HiddenField } from "../../component/HiddenField/index.js";
  import { NumberField } from "../../component/NumberField/index.js";
  import { PasswordField } from "../../component/PasswordField/index.js";
  import { PhoneField } from "../../component/PhoneField/index.js";
  import { RangeField } from "../../component/RangeField/index.js";
  import { RichChoicesField } from "../../component/RichChoicesField/index.js";
  import { SelectField } from "../../component/SelectField/index.js";
  import { SwitchField } from "../../component/SwitchField/index.js";
  import { TextareaField } from "../../component/TextareaField/index.js";
  import { TextField } from "../../component/TextField/index.js";
  import { TimeField } from "../../component/TimeField/index.js";
  import { getFormOwnerContext, readOwnerValue } from "../../utils/index.js";
  import type { FieldProps } from "./types.js";

  let { value = $bindable(), ...props }: FieldProps<Extra, Value, OptionValue> =
    $props();

  const readOwner = getFormOwnerContext();
  const owner = $derived(readOwner());
  // Inside a form with an owner, the field binds to the owner's value by name,
  // unless the caller binds a defined value of its own.
  const valueOwner = $derived(value === undefined ? owner : undefined);

  /**
   * Adds the owner's error (when no `error` is passed) and blur to a field's
   * props. Any owner error shows: when errors exist is the owner's business.
   */
  const withOwner = (rest: Record<string, unknown>) => {
    if (!owner) return rest;
    const ownerOf = owner;
    const name = props.name;
    const onblur = rest.onblur as ((event: FocusEvent) => void) | undefined;
    return {
      ...rest,
      error: rest.error ?? ownerOf.getError?.(name),
      onblur: (event: FocusEvent) => {
        onblur?.(event);
        ownerOf.blur?.(name);
      },
    };
  };

  // The field owns the native input type: `inputType` routes and `type` is
  // dropped, so neither reaches the control.
  // biome-ignore lint/suspicious/noExplicitAny: each branch forwards the props of its own variant
  const routed = $derived.by((): any => {
    const {
      inputType: _inputType,
      type: _type,
      ...rest
    } = props as Record<string, unknown>;
    return withOwner(rest);
  });
  // The bound value's type follows `inputType`, which the branches below
  // narrow; these accessors carry it across without a cast per branch, and
  // read and write the owner's value at the field's path when it is owned.
  const getValue = () =>
    (valueOwner ? readOwnerValue(valueOwner, props.name) : value) as never;
  const setValue = (next: unknown) => {
    if (Object.is(next, untrack(getValue))) return;
    if (valueOwner) valueOwner.setValue(props.name, next);
    else value = next as typeof value;
  };
  // Owned checkboxes that share a name and give a `controlValue` hold an
  // array of the checked ones' values, as react-hook-form's checkboxes do.
  // `bind:group` takes no function binding, so it binds to an accessor.
  const isOwnedGroup = $derived(
    valueOwner !== undefined &&
      (props as { controlValue?: string }).controlValue !== undefined,
  );
  const ownedGroup = {
    get current(): string[] {
      const current: unknown = getValue();
      return Array.isArray(current) ? current : [];
    },
    set current(next: string[]) {
      setValue(next);
    },
  };
  // A custom component gets every prop but the routing ones, and renders its
  // own label, description and error, as React's `CustomComponent` does.
  // biome-ignore lint/suspicious/noExplicitAny: the component's props are the caller's
  const custom = $derived.by((): any => {
    const {
      inputType: _inputType,
      component,
      ...forwarded
    } = props as Record<string, unknown>;
    return { component, forwarded: withOwner(forwarded) };
  });
</script>

{#if props.inputType === "textarea"}<TextareaField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "checkbox"}{#if isOwnedGroup}<CheckboxField {...routed} bind:group={ownedGroup.current} />{:else}<CheckboxField {...routed} bind:value={getValue, setValue} />{/if}{:else if props.inputType === "switch"}<SwitchField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "rating"}<RatingField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "range"}<RangeField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "select"}<SelectField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "choices"}<ChoicesField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "combobox"}<ComboboxField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "hidden"}<HiddenField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "date"}<DateField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "time"}<TimeField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "datetime"}<DateTimeField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "file"}<FileUploadField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "color"}<ColorField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "phone"}<PhoneField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "password"}<PasswordField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "number"}<NumberField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "rich-choices"}<RichChoicesField {...routed} bind:value={getValue, setValue} />{:else if props.inputType === "custom"}<custom.component {...custom.forwarded} bind:value={getValue, setValue} />{:else}<TextField {...routed} inputType={props.inputType} bind:value={getValue, setValue} />{/if}

<!-- @component
A form field pairs a single input with the meaning a user needs to act on it: a
label, optional guidance, the input itself, and validation feedback. `Field`
routes on `inputType` to the matching field component, so one entry point
drives every input. Bind `value`; its type follows `inputType`.

`import { Field } from "@canonical/svelte-ds-global-form";`

@implements ds:global.pattern.field
-->
