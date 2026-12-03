<!-- Ported from @canonical/react-ds-app SideNavigation Item -->

<!--
@component
SideNavigation.Item — the default renderer for a single navigation item.

A flat leaf row, NOT recursive — an entry with children is a
SideNavigation.ItemExpandable instead. The row is `[icon] [label] [end]`:
the leading icon is optional, and the end slot is the optional `slot` (a
badge, count, …), or nothing. An item with a `url` renders as a link via
`link` (default a plain `<a>`); otherwise a non-navigable label.

`tooltip` keeps React's Tooltip wrapper markup around the row and gives it
the tooltip's text as its description, but shows no tooltip: the Svelte
design system has no Tooltip yet.
-->

<script lang="ts">
  import type { LinkAttributes } from "../../types.js";
  import { Icon } from "../Icon/index.js";
  import type { ItemProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds side-navigation-item";

  let {
    url,
    children,
    icon,
    slot,
    disabled = false,
    active = false,
    link,
    tooltip,
    class: className,
    ...rest
  }: ItemProps = $props();

  const descriptionId = $props.id();

  const linkAttributes: LinkAttributes = $derived({
    class: "row",
    href: disabled ? undefined : url,
    "aria-current": active ? "page" : undefined,
  });
</script>

{#snippet row()}
	{#if url}
		{#if link}
			{@render link(linkAttributes, content)}
		{:else}
			<a {...linkAttributes}>{@render content()}</a>
		{/if}
	{:else}
		<span class="row" aria-current={active ? "page" : undefined}>{@render content()}</span>
	{/if}
{/snippet}

{#snippet content()}
	{#if icon}<span class="start"><Icon width="16" height="16" {icon} /></span>{/if}
	<!-- `title` — native-tooltip fallback for the truncated label. Only
	     meaningful when the content is plain text. -->
	<span class="label" title={typeof children === "string" ? children : undefined}>{#if typeof children === "string"}{children}{:else}{@render children?.()}{/if}</span>
	{#if slot}<span class="end slot">{@render slot()}</span>{/if}
{/snippet}

<li
	class={[componentCssClassName, className]}
	data-disabled={disabled || undefined}
	data-active={active || undefined}
	{...rest}
>
	{#if tooltip != null}
		<span class="ds tooltip-area">
			<span class="target" aria-describedby={descriptionId}>{@render row()}</span><span id={descriptionId} hidden>{tooltip}</span>
		</span>
	{:else}
		{@render row()}
	{/if}
</li>
