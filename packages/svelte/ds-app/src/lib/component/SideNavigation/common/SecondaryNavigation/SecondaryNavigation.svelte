<!-- Ported from @canonical/react-ds-app SideNavigation SecondaryNavigation -->

<!--
@component
SideNavigation.SecondaryNavigation — the optional pane beside the primary
navigation, showing a second level of navigation. It holds a header with the
pane's `title` and the navigation content, which scrolls when it exceeds the
available height. It has no footer and cannot be collapsed. Its `<nav>`
landmark is named by the title, distinct from the primary navigation's. Its
items are links and labels only: no icons and no expandables.

At the small breakpoint and below the pane replaces the primary navigation's
content, as a page of its own, under a back button that closes it
(`onback`).
-->

<script lang="ts">
  import { Content } from "../Content/index.js";
  import { Header } from "../Header/index.js";
  import { Icon } from "../Icon/index.js";
  import type { SecondaryNavigationProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds side-navigation-secondary";

  let {
    title,
    root,
    childRows,
    link,
    currentUrl,
    backLabel = "Back",
    onback,
    backElement = $bindable(),
    class: className,
    ...rest
  }: SecondaryNavigationProps = $props();
</script>

<div class={[componentCssClassName, className]} data-mobile-only={childRows ? true : undefined} {...rest}>
	<button class="back" type="button" onclick={onback} bind:this={backElement}>
		<Icon icon="chevron-left" class="caret" />
		<span class="label">{backLabel}</span>
	</button>
	<hr class="divider child-divider" />
	<Header {title} />
	<Content {root} {link} {currentUrl} aria-label={title} {childRows} />
</div>
