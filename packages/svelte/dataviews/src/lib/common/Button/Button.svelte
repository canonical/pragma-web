<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { Icon } from "../Icon/index.js";
  import "@canonical/styles-ds-global/component/Button/styles.css";

  const {
    importance = "primary",
    icon,
    class: className,
    children,
    ...rest
  }: Omit<HTMLButtonAttributes, "children"> & {
    /** How much the button stands out. */
    importance?: "primary" | "secondary" | "tertiary" | undefined;
    /** The name of an icon drawn before the label. */
    icon?: string | undefined;
    /** The label; an icon alone needs an accessible name. */
    children?: Snippet | undefined;
  } = $props();
</script>

<button class={["ds button", importance, className]} {...rest}>{#if icon}<span class="icon"><Icon {icon} /></span>{/if}{#if children}<span class="label">{@render children()}</span>{/if}</button>

<!-- @component
The markup of the design system's button over the shared sheet. The Svelte
design system's own button reads another sheet, which gives the same classes
other rules.
-->
