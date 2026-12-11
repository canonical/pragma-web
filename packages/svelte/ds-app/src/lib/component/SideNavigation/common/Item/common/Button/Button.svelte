<!-- Ported from @canonical/react-ds-app SideNavigation Button -->

<!--
@component
SideNavigation.Item's button variant (`data-variant="button"`) — a row that
performs an action instead of navigating (e.g. "Log out"). A Footer-only row
kind: the content tree accepts links and plain labels, so this variant belongs
in a SideNavigation.Footer, rendered from a `control: "button"` footer item.
`tooltip` keeps React's Tooltip wrapper markup around the row, as Item does.
-->

<script lang="ts">
  import { Icon } from "../../../Icon/index.js";
  import type { ButtonProps } from "./types.js";
  import "../../styles.css";

  const componentCssClassName = "ds side-navigation-item";

  let {
    children,
    icon,
    slot,
    tooltip,
    class: className,
    ...rest
  }: ButtonProps = $props();

  const descriptionId = $props.id();
</script>

{#snippet row()}
	<button class="row" {...rest} type="button">
		{#if icon}<span class="start"><Icon width="16" height="16" {icon} /></span>{/if}
		<!-- `title` — native tooltip fallback for truncated text. -->
		<span class="label" title={typeof children === "string" ? children : undefined}>{#if typeof children === "string"}{children}{:else}{@render children?.()}{/if}</span>
		{#if slot}<span class="end slot">{@render slot()}</span>{/if}
	</button>
{/snippet}

<li
	class={[componentCssClassName, className]}
	data-variant="button"
	data-disabled={rest.disabled || undefined}
>
	{#if tooltip != null}
		<span class="ds tooltip-area">
			<span class="target" aria-describedby={descriptionId}>{@render row()}</span><span id={descriptionId} hidden>{tooltip}</span>
		</span>
	{:else}
		{@render row()}
	{/if}
</li>
