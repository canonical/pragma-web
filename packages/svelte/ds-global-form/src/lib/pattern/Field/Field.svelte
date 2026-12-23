<script lang="ts" generics="Extra extends Record<string, unknown> = Record<string, never>, Value = unknown, OptionValue extends string = string">
  import useOwnedField from "../../common/useOwnedField.svelte.js";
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
  import type { FieldProps } from "./types.js";

  let { value = $bindable(), ...props }: FieldProps<Extra, Value, OptionValue> =
    $props();

  // The field owns the native input type: `inputType` routes and `type` is
  // dropped, so neither reaches the control. Built-in `*Field` components
  // connect to the enclosing form owner themselves; only `custom` needs the
  // router to bridge the owner on its behalf.
  // biome-ignore lint/suspicious/noExplicitAny: each branch forwards the props of its own variant
  const routed = $derived.by((): any => {
    const {
      inputType: _inputType,
      type: _type,
      ...rest
    } = props as Record<string, unknown>;
    return rest;
  });
  // The bound value's type follows `inputType`, which the branches below
  // narrow; these accessors carry the caller's local `value` across without a
  // cast per branch, leaving owner binding to each built-in `*Field`.
  const getLocal = () => value as never;
  const setLocal = (next: unknown) => {
    value = next as typeof value;
  };
  const owned = useOwnedField(
    () => props.name,
    () => value,
    (next) => (value = next),
  );
  // A custom component gets every prop but the routing ones, and renders its
  // own label, description and error, as React's `CustomComponent` does.
  // biome-ignore lint/suspicious/noExplicitAny: the component's props are the caller's
  const custom = $derived.by((): any => {
    const {
      inputType: _inputType,
      component,
      ...forwarded
    } = props as Record<string, unknown>;
    return { component, forwarded: owned.withOwner(forwarded) };
  });
</script>

{#if props.inputType === "textarea"}<TextareaField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "checkbox"}<CheckboxField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "switch"}<SwitchField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "range"}<RangeField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "select"}<SelectField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "choices"}<ChoicesField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "combobox"}<ComboboxField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "hidden"}<HiddenField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "date"}<DateField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "time"}<TimeField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "datetime"}<DateTimeField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "file"}<FileUploadField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "phone"}<PhoneField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "password"}<PasswordField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "number"}<NumberField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "rich-choices"}<RichChoicesField {...routed} bind:value={getLocal, setLocal} />{:else if props.inputType === "custom"}<custom.component {...custom.forwarded} bind:value={owned.getValue, owned.setValue} />{:else}<TextField {...routed} inputType={props.inputType} bind:value={getLocal, setLocal} />{/if}

<!-- @component
A form field pairs a single input with the meaning a user needs to act on it: a
label, optional guidance, the input itself, and validation feedback. `Field`
routes on `inputType` to the matching field component, so one entry point
drives every input. Bind `value`; its type follows `inputType`.

`import { Field } from "@canonical/svelte-ds-global-form";`

The field chrome is attached to the pattern as `Field.Label`,
`Field.Description` and `Field.Error` (and exported tree-shakeably as
`FieldLabel`, `FieldDescription` and `FieldError`): they render the label,
help text and validation message the built-in fields use, so a control outside
a `Form` or a custom field can carry the same chrome.

@implements ds:global.pattern.field
-->
