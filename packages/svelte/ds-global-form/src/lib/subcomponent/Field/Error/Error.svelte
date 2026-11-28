<script lang="ts">
  import { ErrorIcon } from "@canonical/svelte-ds-global";
  import type { ErrorProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds field-error";

  let { id, class: className, style, children }: ErrorProps = $props();
</script>

<!-- The icon is decorative: the alert role already announces the message. --><p {id} {style} class={[componentCssClassName, className]} role="alert"><ErrorIcon />{@render children?.()}</p>

<!-- @component
The validation message of a form field, announced as an alert.

@implements ds:global.subcomponent.field-error
-->
