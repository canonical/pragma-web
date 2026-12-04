<!-- Ported from @canonical/react-ds-app SideNavigation Button -->

<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { fn } from "storybook/test";
  import SideNavShell from "../../../../../../../storybook/navigation/SideNavShell.svelte";
  import Button from "./Button.svelte";

  /** SideNavigation.Button — a Footer-only action row (private). */
  const { Story } = defineMeta({
    title: "Components/SideNavigation/Item/Button",
    component: Button,
    parameters: { layout: "fullscreen" },
  });
</script>

<!-- An action row — e.g. "Log out". -->
<Story name="Default" asChild>
	<SideNavShell list><Button icon="log-out" onclick={fn()} children="Log out" /></SideNavShell>
</Story>

<!-- A disabled action row. -->
<Story name="Disabled" asChild>
	<SideNavShell list><Button icon="log-out" disabled children="Log out" /></SideNavShell>
</Story>

<!-- An action row with a trailing badge. -->
<Story name="WithSlot" asChild>
	<SideNavShell list>
		<Button icon="notifications" onclick={fn()} children="Notifications">
			{#snippet slot()}<span>3</span>{/snippet}
		</Button>
	</SideNavShell>
</Story>
