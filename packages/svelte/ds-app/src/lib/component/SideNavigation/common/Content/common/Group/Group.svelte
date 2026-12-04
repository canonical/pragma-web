<!-- Ported from @canonical/react-ds-app SideNavigation Group -->

<!--
@component
The group role of SideNavigation.Content — a collection of navigation entries
with an optional group header. One of NavTree's direct content entries. Every
group but the first takes a divider (`divider`). Styled by Content's
stylesheet: a role, not a block of its own.
-->

<script lang="ts">
  import { GroupHeader } from "../GroupHeader/index.js";
  import type { GroupProps } from "./types.js";

  const componentCssClassName = "group";

  let {
    label,
    // The divider is hidden for now (operator, 2026-11-28); restore the render below.
    divider: _divider = false,
    children,
    class: className,
    ...rest
  }: GroupProps = $props();
</script>

<section class={[componentCssClassName, className]} {...rest}>
	<!-- {#if divider}<hr class="divider" />{/if} -->
	{#if label != null}<GroupHeader children={label} />{/if}
	<ul class="list">{@render children?.()}</ul>
</section>
