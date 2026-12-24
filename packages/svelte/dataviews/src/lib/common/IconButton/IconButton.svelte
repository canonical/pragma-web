<script lang="ts">
  import type { ComponentProps } from "svelte";
  import { Button } from "../Button/index.js";
  import "@canonical/styles-dataviews/common/IconButtonStandIn/styles.css";

  const {
    class: className,
    ...rest
  }: Omit<ComponentProps<typeof Button>, "children" | "icon"> & {
    /** The name of the button's one icon. */
    icon: string;
  } = $props();
</script>

<Button {...rest} class={["ds icon-button", className]} />

<!-- @component
A button with one icon and no visible label, as the design system's icon
button draws one: it needs an accessible name.
-->
