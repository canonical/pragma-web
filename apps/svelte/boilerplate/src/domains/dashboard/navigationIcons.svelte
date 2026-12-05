<script lang="ts" module>
  import type { IconComponentProps } from "@canonical/svelte-ds-global";
  import {
    BookIcon,
    ConnectedIcon,
    ContainersIcon,
    PodsIcon,
    SettingsIcon,
    SwitcherDashboardIcon,
  } from "@canonical/svelte-ds-global";

  export {
    bookIcon,
    connectedIcon,
    containersIcon,
    podsIcon,
    settingsIcon,
    switcherDashboardIcon,
  };
</script>

<!-- The leading icons of the dashboard's side navigation. -->
{#snippet bookIcon(iconProps: IconComponentProps)}<BookIcon {...iconProps} />{/snippet}
{#snippet connectedIcon(iconProps: IconComponentProps)}<ConnectedIcon {...iconProps} />{/snippet}
{#snippet containersIcon(iconProps: IconComponentProps)}<ContainersIcon {...iconProps} />{/snippet}
{#snippet podsIcon(iconProps: IconComponentProps)}<PodsIcon {...iconProps} />{/snippet}
{#snippet settingsIcon(iconProps: IconComponentProps)}<SettingsIcon {...iconProps} />{/snippet}
{#snippet switcherDashboardIcon(iconProps: IconComponentProps)}<SwitcherDashboardIcon {...iconProps} />{/snippet}
