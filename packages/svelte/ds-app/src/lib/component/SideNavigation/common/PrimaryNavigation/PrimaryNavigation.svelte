<!-- Ported from @canonical/react-ds-app SideNavigation PrimaryNavigation -->

<!--
@component
SideNavigation.PrimaryNavigation — the main pane of the side navigation,
docked to the left of the screen. It holds the header, the navigation content
and the footer: the header stays at the top and the footer at the bottom,
while the content scrolls between them. Collapsed (`expanded` false) it
narrows to a 48px rail showing the header and footer only.
-->

<script lang="ts">
  import type { PrimaryNavigationProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds side-navigation-primary";

  let {
    expanded = true,
    children,
    class: className,
    ...rest
  }: PrimaryNavigationProps = $props();
</script>

<div class={[componentCssClassName, className]} data-expanded={expanded} {...rest}>
	{@render children?.()}
</div>
