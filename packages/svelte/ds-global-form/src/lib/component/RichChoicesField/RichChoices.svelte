<script lang="ts" generics="Value extends string = string">
  import { untrack } from "svelte";
  import {
    isChoiceChecked,
    readEditedChoices,
    toggleChoice,
  } from "../../utils/index.js";
  import { Option } from "./common/index.js";
  import type { RichChoicesProps } from "./types.js";
  import "@canonical/styles-ds-global-form/component/RichChoicesField/styles.css";

  const componentCssClassName = "ds form-rich-choices";

  let {
    id,
    class: className,
    style,
    name,
    isMultiple = false,
    disabled = false,
    required,
    options,
    value = $bindable(),
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    "aria-required": ariaRequired,
    "aria-errormessage": ariaErrorMessage,
    ...rest
  }: RichChoicesProps<Value> = $props();

  // Keeps a choice made before hydration: a pre-effect runs once, in the
  // browser, before the options write their checked state to the
  // server-rendered group, found by its `id` (the field always provides one).
  $effect.pre(() => {
    untrack(() => {
      const groupElement = id ? document.getElementById(id) : null;
      const edited = (
        groupElement ? readEditedChoices(groupElement) : undefined
      ) as Value[] | undefined;
      if (edited) value = isMultiple ? edited : edited.at(0);
    });
  });
  const groupAria = $derived(
    isMultiple
      ? undefined
      : {
          role: "radiogroup",
          "aria-invalid": ariaInvalid,
          "aria-required": ariaRequired,
          "aria-errormessage": ariaErrorMessage,
        },
  );
</script>

<fieldset {...rest} {id} aria-labelledby={ariaLabelledBy} aria-describedby={ariaDescribedBy} {...groupAria} {style} class={[componentCssClassName, className]}>{#each options as option (option.value)}<Option
      {name}
      type={isMultiple ? "checkbox" : "radio"}
      {option}
      disabled={disabled || Boolean(option.disabled)}
      required={isMultiple ? undefined : required}
      aria-invalid={isMultiple ? ariaInvalid : undefined}
      aria-errormessage={isMultiple ? ariaErrorMessage : undefined}
      aria-describedby={isMultiple ? ariaErrorMessage : undefined}
      bind:checked={
        () => isChoiceChecked(value, option.value, isMultiple),
        (checked) => (value = toggleChoice(value, option.value, Boolean(checked), isMultiple))
      }
    />{/each}</fieldset>

<!-- @component
Option group with hidden inputs and freely styled labels (cards, icons, …).
Bind `value` for two-way binding: a string for radios, a string array with
`isMultiple`.
-->
