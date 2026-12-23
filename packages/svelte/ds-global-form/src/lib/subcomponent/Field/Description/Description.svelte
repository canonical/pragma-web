<script lang="ts">
  import type { DescriptionProps } from "./types.js";
  import "@canonical/styles-ds-global-form/subcomponent/Field/Description/styles.css";

  const componentCssClassName = "ds field-description";

  let { id, class: className, style, children }: DescriptionProps = $props();
</script>

<p {id} {style} class={[componentCssClassName, className]}>{@render children?.()}</p>

<!-- @component
The description of a form field: supporting help text shown with the label,
referenced by the control's `aria-describedby`. Part of the Field chrome,
exported tree-shakeably as `FieldDescription` and attached on `Field` as
`Field.Description`.

`import { Field, FieldDescription } from "@canonical/svelte-ds-global-form";`

@implements ds:global.subcomponent.field-description
-->
