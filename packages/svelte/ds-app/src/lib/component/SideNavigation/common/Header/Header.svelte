<!-- Ported from @canonical/react-ds-app SideNavigation Header -->

<!--
@component
SideNavigation.Header — top region holding the logo (the `brand` mark and
the optional application name, at the start) and the collapse toggle (at the
end). The logo links to `logoUrl` when one is given, rendered through the
`link` snippet (default a plain `<a>`): the link carries the application name
(or, without one, `homeLabel`, visually hidden) and stretches over the whole
logo, while the `brand` mark stays outside it, so a brand that is a link of
its own still works. The toggle is omitted when no
`ontoggle` handler is provided. Collapsed: the logo shows its mark only, and
the toggle stacks below it, driven by `data-expanded`.

In the secondary pane the header holds the pane's `title` instead: a
single-line heading that truncates, with no logo and no toggle.
-->

<script lang="ts">
  import type { LinkAttributes } from "../../types.js";
  import { CollapseToggle } from "./common/CollapseToggle/index.js";
  import type { HeaderProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds side-navigation-header";

  let {
    class: className,
    brand,
    applicationName,
    logoUrl,
    link,
    homeLabel = "Home",
    expanded,
    ontoggle,
    collapseControls,
    collapseToggleMessages,
    title,
    ...rest
  }: HeaderProps = $props();

  const logoAttributes: LinkAttributes = $derived({
    class: "logo-link",
    href: logoUrl,
  });
</script>

{#snippet name()}
	{#if applicationName != null}
		<h1 class="title">{#if typeof applicationName === "string"}{applicationName}{:else}{@render applicationName()}{/if}</h1>
	{:else if logoUrl}
		<span class="home">{homeLabel}</span>
	{/if}
{/snippet}

{#if title != null}
	<header class={[componentCssClassName, className]} {...rest}>
		<h2 class="pane-title" title={typeof title === "string" ? title : undefined}>{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</h2>
	</header>
{:else}
	<header
		class={[componentCssClassName, className]}
		data-expanded={expanded}
		{...rest}
	>
		<div class="logo">
			<span class="logo-mark">{@render brand?.()}</span>
			<!-- The link stretches over the whole logo. The mark sits outside it,
			     so a brand that is a link of its own stays valid and clickable.
			     Collapsed, the name is visually hidden but still names the link. -->
			{#if logoUrl}
				{#if link}
					{@render link(logoAttributes, name)}
				{:else}
					<a {...logoAttributes}>{@render name()}</a>
				{/if}
			{:else}
				{@render name()}
			{/if}
		</div>
		{#if ontoggle}
			<CollapseToggle
				{expanded}
				aria-controls={collapseControls}
				messages={collapseToggleMessages}
				onclick={ontoggle}
			/>
		{/if}
	</header>
{/if}
