<!-- Ported from @canonical/react-ds-app SideNavigation ItemSecondary -->

<!--
@component
SideNavigation.ItemSecondary — a primary navigation row that shows its
children in the secondary navigation pane instead of linking or expanding
inline. A disclosure `<button>`: `aria-expanded` reflects whether its pane is
showing, and `aria-controls` points at the pane while it does. The end slot is
a right-pointing chevron. `active` marks the row whose pane holds the current
page.
-->

<script lang="ts">
  import { Icon } from "../Icon/index.js";
  import type { ItemSecondaryProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds side-navigation-item-secondary";

  let {
    children,
    icon,
    disabled = false,
    open = false,
    active = false,
    controls,
    ontoggle,
    class: className,
    ...rest
  }: ItemSecondaryProps = $props();
</script>

<li
	class={[componentCssClassName, className]}
	data-active={active || undefined}
	{...rest}
>
	<button
		class="row"
		type="button"
		{disabled}
		aria-expanded={open}
		aria-controls={open ? controls : undefined}
		onclick={ontoggle}
	>
		{#if icon}<span class="start"><Icon width="16" height="16" {icon} /></span>{/if}
		<!-- `title` — native tooltip fallback for truncated text. -->
		<span class="label" title={typeof children === "string" ? children : undefined}>{#if typeof children === "string"}{children}{:else}{@render children?.()}{/if}</span>
		<Icon icon="chevron-right" class="end caret" />
	</button>
</li>
