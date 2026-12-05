<!-- Ported from @canonical/react-ds-app storybook/navigation/fixtures -->

<!--
Story fixtures for SideNavigation. Story-only; tests define their own
fixtures. Each content fixture is a `NavRoot` (the root node itself is not
rendered): its direct children are groups, and a group's children are the
navigable leaves, which may carry a leading `icon` and trailing `slot`. The
MAAS and LXD trees mirror those apps' real navigation.
-->

<script lang="ts" module>
  import type { IconComponentProps } from "@canonical/svelte-ds-global";
  import {
    ArchiveIcon,
    Badge,
    BookIcon,
    BugIcon,
    BundleIcon,
    CheckmarkIcon,
    ClipboardListIcon,
    CloseIcon,
    ClusterHostIcon,
    CodeIcon,
    CommentsIcon,
    ConnectedIcon,
    ContainersIcon,
    ControllersIcon,
    DarkThemeIcon,
    FileIcon,
    HomeIcon,
    ImageIcon,
    InformationIcon,
    LightThemeIcon,
    LockedIcon,
    LogOutIcon,
    MachinesIcon,
    PodsIcon,
    ProfilesIcon,
    SearchIcon,
    SettingsIcon,
    StatusIcon,
    SystemThemeIcon,
    TagIcon,
    UnitsIcon,
    UserIcon,
    WarningIcon,
  } from "@canonical/svelte-ds-global";
  import type { ContextSwitcherItem } from "../../lib/component/SideNavigation/common/ContextSwitcher/types.js";
  import { createHelpItem } from "../../lib/component/SideNavigation/helpItem.js";
  import type {
    FooterRoot,
    NavRoot,
  } from "../../lib/component/SideNavigation/types.js";

  // --- MAAS (Metal as a Service) -------------------------------------------
  // Mirrors maas-ui's grouped sidebar. Internal route paths; a real deployment
  // serves these under a base prefix (e.g. /MAAS/r/...).

  /** MAAS main navigation — grouped hardware/KVM/organisation/config/networking. */
  export const maasContentRoot: NavRoot = {
    key: "maas-content-root",
    items: [
      {
        key: "hardware",
        label: "Hardware",
        items: [
          {
            url: "/machines",
            label: "Machines",
            icon: machinesIcon,
            slot: badge42,
          },
          { url: "/devices", label: "Devices", icon: unitsIcon },
          { url: "/controllers", label: "Controllers", icon: controllersIcon },
        ],
      },
      {
        key: "kvm",
        label: "KVM",
        items: [
          { url: "/kvm/lxd", label: "LXD", icon: containersIcon },
          { url: "/kvm/virsh", label: "Virsh", icon: podsIcon },
        ],
      },
      {
        key: "organisation",
        label: "Organisation",
        items: [
          { url: "/tags", label: "Tags", icon: tagIcon },
          { url: "/zones", label: "AZs", icon: clusterHostIcon },
          { url: "/pools", label: "Pools", icon: podsIcon },
        ],
      },
      {
        key: "configuration",
        label: "Configuration",
        items: [{ url: "/images", label: "Images", icon: imageIcon }],
      },
      {
        key: "networking",
        label: "Networking",
        items: [
          { url: "/networks", label: "Networks", icon: connectedIcon },
          { url: "/domains", label: "DNS", icon: codeIcon },
          {
            url: "/network-discovery",
            label: "Network discovery",
            icon: searchIcon,
          },
        ],
      },
      // The mandatory collapsible "Help" item, with an external link to legal
      // information (the 24.04 spec §1.1) — an unlabelled trailing group, the common
      // placement for it.
      { key: "help-group", items: [createHelpItem("/legal")] },
    ],
  };

  /**
   * MAAS footer — admin settings and the logged-in user. Flat
   * `FooterRoot`: the "Log out" row demonstrates the Footer-only button
   * vocabulary flowing through data (`control`/`onClick`).
   */
  export const maasFooterRoot: FooterRoot = {
    key: "maas-footer-root",
    items: [
      { url: "/settings", label: "Settings", icon: settingsIcon },
      { url: "/account/prefs", label: "Ada Lovelace", icon: userIcon },
      { label: "Log out", icon: logOutIcon, control: "button" },
    ],
  };

  // --- LXD UI --------------------------------------------------------------
  // Mirrors lxd-ui's project-scoped sidebar (default project).

  /** LXD main navigation — project-scoped, default project. */
  export const lxdContentRoot: NavRoot = {
    key: "lxd-content-root",
    items: [
      {
        key: "lxd-primary",
        items: [
          {
            url: "/ui/project/default/instances",
            label: "Instances",
            icon: containersIcon,
          },
          {
            url: "/ui/project/default/profiles",
            label: "Profiles",
            icon: profilesIcon,
          },
        ],
      },
      {
        key: "networking",
        label: "Networking",
        items: [
          {
            url: "/ui/project/default/networks",
            label: "Networks",
            icon: connectedIcon,
          },
          {
            url: "/ui/project/default/network-acls",
            label: "ACLs",
            icon: lockedIcon,
          },
          {
            url: "/ui/project/default/network-ipam",
            label: "IPAM",
            icon: codeIcon,
          },
        ],
      },
      {
        key: "storage",
        label: "Storage",
        items: [
          {
            url: "/ui/project/default/storage/pools",
            label: "Pools",
            icon: podsIcon,
          },
          {
            url: "/ui/project/default/storage/volumes",
            label: "Volumes",
            icon: bundleIcon,
          },
          {
            url: "/ui/project/default/storage/buckets",
            label: "Buckets",
            icon: archiveIcon,
          },
        ],
      },
      {
        key: "lxd-server",
        label: "Server",
        items: [
          { url: "/ui/server", label: "Server", icon: clusterHostIcon },
          { url: "/ui/operations", label: "Operations", icon: statusIcon },
          {
            url: "/ui/warnings?status=new",
            label: "Warnings",
            icon: warningIcon,
            slot: badge3,
          },
          { url: "/ui/settings", label: "Settings", icon: settingsIcon },
        ],
      },
      // The mandatory collapsible "Help" item, with an external link to legal
      // information (the 24.04 spec §1.1) — an unlabelled trailing group.
      {
        key: "help-group",
        items: [createHelpItem("/legal")],
      },
    ],
  };

  /** LXD footer — user label, docs link, and action buttons. */
  export const lxdFooterRoot: FooterRoot = {
    key: "lxd-footer-root",
    items: [
      { label: "admin", icon: userIcon },
      {
        url: "https://documentation.ubuntu.com/lxd/",
        label: "Documentation",
        icon: bookIcon,
      },
      { label: "Report a bug", icon: bugIcon, control: "button" },
      { label: "Log out", icon: logOutIcon, control: "button" },
    ],
  };

  // --- Context switcher (the "with ContextSwitcher" story) ------------------

  /**
   * A content root exercising every content-row shape neither MAAS nor LXD's
   * fixtures carry: a plain-label row (non-navigable), an `ItemExpandable`
   * whose children are url links (external documentation), and a second whose
   * children are plain labels (a non-navigable theme picker) — both
   * disclosure flavors side by side.
   */
  export const contextSwitcherContentRoot: NavRoot = {
    key: "context-switcher-content-root",
    items: [
      {
        key: "workspace",
        label: "Workspace",
        items: [
          { url: "/overview", label: "Overview", icon: statusIcon },
          {
            url: "/maintenance",
            label: "Maintenance window",
            icon: warningIcon,
          },
        ],
      },
      {
        key: "resources",
        label: "Documentation",
        items: [
          {
            url: "/documentation",
            label: "Documentation",
            icon: bookIcon,
          },
          {
            url: "/server/docs",
            label: "Server guide",
            icon: profilesIcon,
          },
          {
            url: "/community",
            label: "Community",
            icon: commentsIcon,
          },
        ],
      },
      {
        key: "legal",
        label: "Legal",
        items: [
          {
            key: "policies",
            label: "Policies",
            icon: clipboardListIcon,
            items: [
              {
                url: "/legal/privacy",
                label: "Privacy Policy",
                icon: lockedIcon,
              },
              {
                url: "/legal/terms",
                label: "Terms of Service",
                icon: fileIcon,
              },
              {
                url: "/legal/cookie",
                label: "Cookie Policy",
                icon: informationIcon,
              },
            ],
          },
        ],
      },
    ],
  };

  // --- Context switcher (the "with ContextSwitcher" story) ------------------
  // Exercises the footer's full row vocabulary through `footerRoot` data:
  // plain links, depth-1 `ExpandableFooterItem` disclosures, and the
  // Footer-only button rows (`control: "button"`).

  /**
   * A footer exercising every footer-row shape: a plain link, a depth-1
   * `ExpandableFooterItem` (plain-label "theme" options — no pages of their
   * own), and the Footer-only button row (`control: "button"`).
   */
  export const contextSwitcherFooterRoot: FooterRoot = {
    key: "context-switcher-footer-root",
    items: [
      { url: "/account", label: "Ada Lovelace", icon: userIcon },
      {
        label: "Theme",
        icon: darkThemeIcon,
        items: [
          { label: "Light", icon: lightThemeIcon, control: "button" },
          { label: "Dark", icon: darkThemeIcon, control: "button" },
          { label: "System", icon: systemThemeIcon, control: "button" },
        ],
      },
      { label: "Log out", icon: logOutIcon, control: "button" },
    ],
  };

  // --- Context fixtures (the 24.04 spec §4.5) --------------------------------------

  /**
   * LXD's project switcher — the spec's own example. url-bearing contexts:
   * selecting one fires `oncontextchange` with the `url` aboard, and the
   * consumer routes with their own router wrapper (that callback is the
   * custom router adapter — the menu's APG constraint means every row is a
   * `<div role="menuitem">`, so there is no render target for a
   * `link` snippet inside the popup).
   */
  export const lxdProjectContexts: ContextSwitcherItem[] = [
    {
      key: "default",
      name: "default",
      url: "/ui/project/default/instances",
      description: "The default project",
    },
    {
      key: "staging",
      name: "staging",
      url: "/ui/project/staging/instances",
      description: "Pre-production environment",
      badge: badge12,
    },
    {
      key: "sandbox",
      name: "sandbox",
      url: "/ui/project/sandbox/instances",
      description: "Experiments",
    },
  ];

  // --- Generic fixtures (edge cases) ---------------------------------------

  /**
   * Minimal fixture — a single unlabelled level-1 group of leaves (no header).
   * Visually flat; useful for base rendering without group headers.
   */
  export const flatRoot: NavRoot = {
    key: "flat-root",
    items: [
      {
        key: "flat-group",
        items: [
          { url: "/one", label: "One", icon: homeIcon },
          {
            url: "/two",
            label: "Two",
            icon: bookIcon,
            slot: badge7,
          },
          { url: "/three", label: "Three", icon: tagIcon },
        ],
      },
    ],
  };

  /** Fixture exercising a disabled leaf. */
  export const withDisabledRoot: NavRoot = {
    key: "disabled-root",
    items: [
      {
        key: "disabled-group",
        label: "States",
        items: [
          { url: "/available", label: "Available", icon: checkmarkIcon },
          {
            url: "/unavailable",
            label: "Unavailable",
            icon: closeIcon,
            disabled: true,
          },
        ],
      },
    ],
  };

  /** Empty fixture — root with no children. Useful for empty-state rendering. */
  export const emptyRoot: NavRoot = {
    key: "empty-root",
    items: [],
  };
</script>

{#snippet badge42()}<Badge value={42} criticality="warning" />{/snippet}
{#snippet badge12()}<Badge value={12} criticality="warning" />{/snippet}
{#snippet badge7()}<Badge value={7} criticality="warning" />{/snippet}
{#snippet badge3()}<Badge value={3} criticality="warning" />{/snippet}

<!-- Leading icons, one per glyph the fixtures use. -->
{#snippet archiveIcon(iconProps: IconComponentProps)}<ArchiveIcon {...iconProps} />{/snippet}
{#snippet bookIcon(iconProps: IconComponentProps)}<BookIcon {...iconProps} />{/snippet}
{#snippet bugIcon(iconProps: IconComponentProps)}<BugIcon {...iconProps} />{/snippet}
{#snippet bundleIcon(iconProps: IconComponentProps)}<BundleIcon {...iconProps} />{/snippet}
{#snippet checkmarkIcon(iconProps: IconComponentProps)}<CheckmarkIcon {...iconProps} />{/snippet}
{#snippet clipboardListIcon(iconProps: IconComponentProps)}<ClipboardListIcon {...iconProps} />{/snippet}
{#snippet closeIcon(iconProps: IconComponentProps)}<CloseIcon {...iconProps} />{/snippet}
{#snippet clusterHostIcon(iconProps: IconComponentProps)}<ClusterHostIcon {...iconProps} />{/snippet}
{#snippet codeIcon(iconProps: IconComponentProps)}<CodeIcon {...iconProps} />{/snippet}
{#snippet commentsIcon(iconProps: IconComponentProps)}<CommentsIcon {...iconProps} />{/snippet}
{#snippet connectedIcon(iconProps: IconComponentProps)}<ConnectedIcon {...iconProps} />{/snippet}
{#snippet containersIcon(iconProps: IconComponentProps)}<ContainersIcon {...iconProps} />{/snippet}
{#snippet controllersIcon(iconProps: IconComponentProps)}<ControllersIcon {...iconProps} />{/snippet}
{#snippet darkThemeIcon(iconProps: IconComponentProps)}<DarkThemeIcon {...iconProps} />{/snippet}
{#snippet fileIcon(iconProps: IconComponentProps)}<FileIcon {...iconProps} />{/snippet}
{#snippet homeIcon(iconProps: IconComponentProps)}<HomeIcon {...iconProps} />{/snippet}
{#snippet imageIcon(iconProps: IconComponentProps)}<ImageIcon {...iconProps} />{/snippet}
{#snippet informationIcon(iconProps: IconComponentProps)}<InformationIcon {...iconProps} />{/snippet}
{#snippet lightThemeIcon(iconProps: IconComponentProps)}<LightThemeIcon {...iconProps} />{/snippet}
{#snippet lockedIcon(iconProps: IconComponentProps)}<LockedIcon {...iconProps} />{/snippet}
{#snippet logOutIcon(iconProps: IconComponentProps)}<LogOutIcon {...iconProps} />{/snippet}
{#snippet machinesIcon(iconProps: IconComponentProps)}<MachinesIcon {...iconProps} />{/snippet}
{#snippet podsIcon(iconProps: IconComponentProps)}<PodsIcon {...iconProps} />{/snippet}
{#snippet profilesIcon(iconProps: IconComponentProps)}<ProfilesIcon {...iconProps} />{/snippet}
{#snippet searchIcon(iconProps: IconComponentProps)}<SearchIcon {...iconProps} />{/snippet}
{#snippet settingsIcon(iconProps: IconComponentProps)}<SettingsIcon {...iconProps} />{/snippet}
{#snippet statusIcon(iconProps: IconComponentProps)}<StatusIcon {...iconProps} />{/snippet}
{#snippet systemThemeIcon(iconProps: IconComponentProps)}<SystemThemeIcon {...iconProps} />{/snippet}
{#snippet tagIcon(iconProps: IconComponentProps)}<TagIcon {...iconProps} />{/snippet}
{#snippet unitsIcon(iconProps: IconComponentProps)}<UnitsIcon {...iconProps} />{/snippet}
{#snippet userIcon(iconProps: IconComponentProps)}<UserIcon {...iconProps} />{/snippet}
{#snippet warningIcon(iconProps: IconComponentProps)}<WarningIcon {...iconProps} />{/snippet}
