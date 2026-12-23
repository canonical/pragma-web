<script lang="ts">
  import type { ErrorProps } from "./types.js";
  import "@canonical/styles-ds-global-form/subcomponent/Field/Error/styles.css";

  const componentCssClassName = "ds field-error";

  let { id, class: className, style, children }: ErrorProps = $props();
</script>

<!-- The icon is decorative: the alert role already announces the message. --><p {id} {style} class={[componentCssClassName, className]} role="alert"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon" aria-hidden="true"><use href="/icons/error.svg#error"></use></svg>{@render children?.()}</p>

<!-- @component
The validation message of a form field: the error shown when an entry is
rejected, announced as an alert. Part of the Field chrome, exported
tree-shakeably as `FieldError` and attached on `Field` as `Field.Error`.

`import { Field, FieldError } from "@canonical/svelte-ds-global-form";`

@implements ds:global.subcomponent.field-error
-->
