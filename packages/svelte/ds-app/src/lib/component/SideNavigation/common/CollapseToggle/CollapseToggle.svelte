<!-- Ported from @canonical/react-ds-app SideNavigation CollapseToggle -->

<!--
@component
SideNavigation.CollapseToggle — icon-only button that expands or collapses
the navigation rail. Carries the disclosure ARIA contract: `aria-expanded`
reflects the current state and `aria-controls` should point at the id of the
region it toggles. Hovering for 1s shows a tooltip naming the action
("Collapse"/"Expand"); the `<button>`'s own `aria-label` carries the fuller
"Collapse/Expand navigation" text.

The tooltip's message follows `expanded` as a live snippet, so the button —
and with it keyboard focus and hover state — survives every toggle.
-->

<script lang="ts">
  import {
    CollapseSideNavIcon,
    ExpandSideNavIcon,
    TooltipEngine,
  } from "@canonical/svelte-ds-global";
  import { DEFAULT_MESSAGES } from "./constants.js";
  import type { CollapseToggleProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds collapse-toggle";

  // 1s hover before the tooltip shows (design-ratified value pending final
  // confirmation with design).
  const TOOLTIP_ACTIVATE_DELAY_MS = 1000;

  let {
    class: className,
    expanded = true,
    messages: messagesProp,
    "aria-label": ariaLabel,
    ...rest
  }: CollapseToggleProps = $props();

  const messages = $derived({ ...DEFAULT_MESSAGES, ...messagesProp });
</script>

<TooltipEngine activateDelay={TOOLTIP_ACTIVATE_DELAY_MS}>
	{#snippet message()}{expanded ? messages.collapse() : messages.expand()}{/snippet}
	<button
		class={[componentCssClassName, className]}
		aria-expanded={expanded}
		aria-label={ariaLabel ??
			(expanded ? messages.collapseNavigation() : messages.expandNavigation())}
		{...rest}
		type="button"
	>
		<!-- Desktop: an icon. Below the small breakpoint (<620px), a text
		     label reading "Menu"/"Close menu" replaces it — CSS-toggled
		     siblings (see styles.css), so it stays SSR-identical. -->
		{#if expanded}<CollapseSideNavIcon />{:else}<ExpandSideNavIcon />{/if}
		<span>{expanded ? messages.closeMenu() : messages.openMenu()}</span>
	</button>
</TooltipEngine>
