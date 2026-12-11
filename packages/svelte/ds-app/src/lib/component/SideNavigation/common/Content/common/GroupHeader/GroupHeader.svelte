<!-- Ported from @canonical/react-ds-app SideNavigation GroupHeader -->

<!--
@component
The group header role of SideNavigation.Content — the optional label naming
the category of a group's items. Purely presentational; rendered by Group when
its `label` is set, and styled by Content's stylesheet.
-->

<script lang="ts">
  import type { GroupHeaderProps } from "./types.js";

  const componentCssClassName = "group-header";

  let { children, class: className, ...rest }: GroupHeaderProps = $props();
</script>

<!-- `title` — native tooltip fallback for a truncated header. Only
     meaningful when the header is plain text. -->
<span
	class={[componentCssClassName, className]}
	title={typeof children === "string" ? children : undefined}
	{...rest}
>{#if typeof children === "string"}{children}{:else}{@render children?.()}{/if}</span>
