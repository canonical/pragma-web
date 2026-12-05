<!-- Ported from @canonical/react-ds-app SideNavigation ItemButton -->

<script lang="ts" module>
  import type { IconComponentProps } from "@canonical/svelte-ds-global";
  import { LogOutIcon, NotificationsIcon } from "@canonical/svelte-ds-global";
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { fn } from "storybook/test";
  import SideNavShell from "../../../../../storybook/navigation/SideNavShell.svelte";
  import ItemButton from "./ItemButton.svelte";

  /** SideNavigation.ItemButton — a Footer-only action row (private). */
  const { Story } = defineMeta({
    title: "Components/SideNavigation/ItemButton",
    component: ItemButton,
    parameters: { layout: "fullscreen" },
  });
</script>

<!-- An action row — e.g. "Log out". -->
<Story name="Default" asChild>
	<SideNavShell list><ItemButton icon={logOutIcon} onclick={fn()} children="Log out" /></SideNavShell>
</Story>

<!-- A disabled action row. -->
<Story name="Disabled" asChild>
	<SideNavShell list><ItemButton icon={logOutIcon} disabled children="Log out" /></SideNavShell>
</Story>

<!-- An action row with a trailing badge. -->
<Story name="WithSlot" asChild>
	<SideNavShell list>
		<ItemButton icon={notificationsIcon} onclick={fn()} children="Notifications">
			{#snippet slot()}<span>3</span>{/snippet}
		</ItemButton>
	</SideNavShell>
</Story>

{#snippet logOutIcon(iconProps: IconComponentProps)}<LogOutIcon {...iconProps} />{/snippet}
{#snippet notificationsIcon(iconProps: IconComponentProps)}<NotificationsIcon {...iconProps} />{/snippet}
