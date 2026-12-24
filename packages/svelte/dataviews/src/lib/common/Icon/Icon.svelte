<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import "@canonical/styles-ds-global/component/Icon/styles.css";

  const {
    icon,
    class: className,
    "aria-label": label,
  }: {
    /** The icon's name in the design system's icon set. */
    icon: string;
    class?: ClassValue | undefined;
    /** Names the icon, which is otherwise hidden from assistive technology. */
    "aria-label"?: string | undefined;
  } = $props();
</script>

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class={["ds icon", className]} role={label ? "img" : undefined} aria-hidden={label ? undefined : true} aria-label={label}><use href="/icons/{icon}.svg#{icon}"></use></svg>

<!-- @component
The markup of the design system's icon, which the Svelte design system does
not offer yet, over the shared sheet.
-->
