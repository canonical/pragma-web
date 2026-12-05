<!-- Ported from @canonical/react-ds-app SideNavigation Group -->

<script lang="ts" module>
  import type { IconComponentProps } from "@canonical/svelte-ds-global";
  import {
    ConnectedIcon,
    MachinesIcon,
    UnitsIcon,
  } from "@canonical/svelte-ds-global";
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import SideNavShell from "../../../../../storybook/navigation/SideNavShell.svelte";
  import { Item } from "../Item/index.js";
  import Group from "./Group.svelte";

  /** SideNavigation.Group — a named collection of rows (private). */
  const { Story } = defineMeta({
    title: "Components/SideNavigation/Group",
    component: Group,
    parameters: { layout: "fullscreen" },
  });
</script>

<!-- A labelled group of items. -->
<Story name="Labelled" asChild>
	<SideNavShell>
		<Group label="Hardware">
			<Item url="/machines" icon={machinesIcon} children="Machines" />
			<Item url="/devices" icon={unitsIcon} children="Devices" />
		</Group>
	</SideNavShell>
</Story>

<!-- An unlabelled group — no header rendered. -->
<Story name="Unlabelled" asChild>
	<SideNavShell>
		<Group>
			<Item url="/one" children="One" />
			<Item url="/two" children="Two" />
		</Group>
	</SideNavShell>
</Story>

<!-- A later group: it starts with a divider. -->
<Story name="WithDivider" asChild>
	<SideNavShell>
		<Group label="Networking" divider>
			<Item url="/networks" icon={connectedIcon} children="Networks" />
		</Group>
	</SideNavShell>
</Story>

{#snippet connectedIcon(iconProps: IconComponentProps)}<ConnectedIcon {...iconProps} />{/snippet}
{#snippet machinesIcon(iconProps: IconComponentProps)}<MachinesIcon {...iconProps} />{/snippet}
{#snippet unitsIcon(iconProps: IconComponentProps)}<UnitsIcon {...iconProps} />{/snippet}
