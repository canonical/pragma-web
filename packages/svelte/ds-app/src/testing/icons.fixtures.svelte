<!--
Leading-icon snippets for the tests, one per glyph they use, and the same
snippets by ds-assets icon name for the plain-data golden cases.
-->

<script lang="ts" module>
  import type { IconComponentProps } from "@canonical/svelte-ds-global";
  import {
    CertificateIcon,
    DarkThemeIcon,
    HelpIcon,
    LightThemeIcon,
    LogOutIcon,
    MachinesIcon,
    SettingsIcon,
    UnitsIcon,
    UserIcon,
  } from "@canonical/svelte-ds-global";
  import type { IconSnippet } from "../lib/component/SideNavigation/types.js";

  /** The snippets by the ds-assets name of the icon they render. */
  export const iconSnippets: Record<string, IconSnippet> = {
    certificate: certificateIcon,
    "dark-theme": darkThemeIcon,
    help: helpIcon,
    "light-theme": lightThemeIcon,
    "log-out": logOutIcon,
    machines: machinesIcon,
    settings: settingsIcon,
    units: unitsIcon,
    user: userIcon,
  };

  export {
    certificateIcon,
    darkThemeIcon,
    helpIcon,
    lightThemeIcon,
    logOutIcon,
    machinesIcon,
    settingsIcon,
    unitsIcon,
    userIcon,
  };
</script>

{#snippet certificateIcon(iconProps: IconComponentProps)}<CertificateIcon {...iconProps} />{/snippet}
{#snippet darkThemeIcon(iconProps: IconComponentProps)}<DarkThemeIcon {...iconProps} />{/snippet}
{#snippet helpIcon(iconProps: IconComponentProps)}<HelpIcon {...iconProps} />{/snippet}
{#snippet lightThemeIcon(iconProps: IconComponentProps)}<LightThemeIcon {...iconProps} />{/snippet}
{#snippet logOutIcon(iconProps: IconComponentProps)}<LogOutIcon {...iconProps} />{/snippet}
{#snippet machinesIcon(iconProps: IconComponentProps)}<MachinesIcon {...iconProps} />{/snippet}
{#snippet settingsIcon(iconProps: IconComponentProps)}<SettingsIcon {...iconProps} />{/snippet}
{#snippet unitsIcon(iconProps: IconComponentProps)}<UnitsIcon {...iconProps} />{/snippet}
{#snippet userIcon(iconProps: IconComponentProps)}<UserIcon {...iconProps} />{/snippet}
