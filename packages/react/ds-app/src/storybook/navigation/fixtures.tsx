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
} from "@canonical/react-ds-global";
import type { ContextSwitcherItem } from "../../lib/SideNavigation/common/ContextSwitcher/types.js";
import { createHelpItem } from "../../lib/SideNavigation/helpItem.js";
import type { FooterRoot, NavRoot } from "../../lib/SideNavigation/types.js";

/**
 * Story fixtures for SideNavigation. Story-only (this folder is excluded
 * from the package build); tests define their own minimal fixtures inline.
 *
 * Each fixture is a `NavRoot` (the root node itself is not rendered): its
 * direct children are groups, and a group's children are the navigable
 * leaves, which may carry a leading `icon` and trailing `slot`. The MAAS
 * and LXD trees mirror those apps' real left-hand navigation.
 */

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
          icon: MachinesIcon,
          slot: <Badge value={42} criticality="warning" />,
        },
        { url: "/devices", label: "Devices", icon: UnitsIcon },
        { url: "/controllers", label: "Controllers", icon: ControllersIcon },
      ],
    },
    {
      key: "kvm",
      label: "KVM",
      items: [
        { url: "/kvm/lxd", label: "LXD", icon: ContainersIcon },
        { url: "/kvm/virsh", label: "Virsh", icon: PodsIcon },
      ],
    },
    {
      key: "organisation",
      label: "Organisation",
      items: [
        { url: "/tags", label: "Tags", icon: TagIcon },
        { url: "/zones", label: "AZs", icon: ClusterHostIcon },
        { url: "/pools", label: "Pools", icon: PodsIcon },
      ],
    },
    {
      key: "configuration",
      label: "Configuration",
      items: [{ url: "/images", label: "Images", icon: ImageIcon }],
    },
    {
      key: "networking",
      label: "Networking",
      items: [
        { url: "/networks", label: "Networks", icon: ConnectedIcon },
        { url: "/domains", label: "DNS", icon: CodeIcon },
        {
          url: "/network-discovery",
          label: "Network discovery",
          icon: SearchIcon,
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
    { url: "/settings", label: "Settings", icon: SettingsIcon },
    { url: "/account/prefs", label: "Ada Lovelace", icon: UserIcon },
    { label: "Log out", icon: LogOutIcon, control: "button" },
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
          icon: ContainersIcon,
        },
        {
          url: "/ui/project/default/profiles",
          label: "Profiles",
          icon: ProfilesIcon,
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
          icon: ConnectedIcon,
        },
        {
          url: "/ui/project/default/network-acls",
          label: "ACLs",
          icon: LockedIcon,
        },
        {
          url: "/ui/project/default/network-ipam",
          label: "IPAM",
          icon: CodeIcon,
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
          icon: PodsIcon,
        },
        {
          url: "/ui/project/default/storage/volumes",
          label: "Volumes",
          icon: BundleIcon,
        },
        {
          url: "/ui/project/default/storage/buckets",
          label: "Buckets",
          icon: ArchiveIcon,
        },
      ],
    },
    {
      key: "lxd-server",
      label: "Server",
      items: [
        { url: "/ui/server", label: "Server", icon: ClusterHostIcon },
        { url: "/ui/operations", label: "Operations", icon: StatusIcon },
        {
          url: "/ui/warnings?status=new",
          label: "Warnings",
          icon: WarningIcon,
          slot: <Badge value={3} criticality="warning" />,
        },
        { url: "/ui/settings", label: "Settings", icon: SettingsIcon },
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
    { label: "admin", icon: UserIcon },
    {
      url: "https://documentation.ubuntu.com/lxd/",
      label: "Documentation",
      icon: BookIcon,
    },
    { label: "Report a bug", icon: BugIcon, control: "button" },
    { label: "Log out", icon: LogOutIcon, control: "button" },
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
        { url: "/overview", label: "Overview", icon: StatusIcon },
        { url: "/maintenance", label: "Maintenance window", icon: WarningIcon },
      ],
    },
    {
      key: "resources",
      label: "Documentation",
      items: [
        {
          url: "/documentation",
          label: "Documentation",
          icon: BookIcon,
        },
        {
          url: "/server/docs",
          label: "Server guide",
          icon: ProfilesIcon,
        },
        {
          url: "/community",
          label: "Community",
          icon: CommentsIcon,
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
          icon: ClipboardListIcon,
          items: [
            {
              url: "/legal/privacy",
              label: "Privacy Policy",
              icon: LockedIcon,
            },
            { url: "/legal/terms", label: "Terms of Service", icon: FileIcon },
            {
              url: "/legal/cookie",
              label: "Cookie Policy",
              icon: InformationIcon,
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
    { url: "/account", label: "Ada Lovelace", icon: UserIcon },
    {
      label: "Theme",
      icon: DarkThemeIcon,
      items: [
        { label: "Light", icon: LightThemeIcon, control: "button" },
        { label: "Dark", icon: DarkThemeIcon, control: "button" },
        { label: "System", icon: SystemThemeIcon, control: "button" },
      ],
    },
    { label: "Log out", icon: LogOutIcon, control: "button" },
  ],
};

// --- Context fixtures (the 24.04 spec §4.5) --------------------------------------

/**
 * LXD's project switcher — the spec's own example. url-bearing contexts:
 * selecting one fires `onContextChange` with the `url` aboard, and the
 * consumer routes with their own router wrapper (that callback is the
 * custom router adapter — the menu's APG constraint means every row is a
 * `<div role="menuitem">`, so there is no render target for a
 * `LinkComponent` inside the popup).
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
    badge: <Badge value={12} criticality="warning" />,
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
        { url: "/one", label: "One", icon: HomeIcon },
        {
          url: "/two",
          label: "Two",
          icon: BookIcon,
          slot: <Badge value={7} criticality="warning" />,
        },
        { url: "/three", label: "Three", icon: TagIcon },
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
        { url: "/available", label: "Available", icon: CheckmarkIcon },
        {
          url: "/unavailable",
          label: "Unavailable",
          icon: CloseIcon,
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
