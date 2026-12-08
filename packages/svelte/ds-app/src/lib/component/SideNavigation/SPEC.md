# SideNavigation — Svelte port

A port of `@canonical/react-ds-app` SideNavigation. Markup, classes, ARIA,
IDs and behaviour match React, and both follow the design-system anatomy;
the remaining gaps are listed under
[Differences from React](#differences-from-react). The stylesheets are
React's, unchanged apart from their header comment.

## Anatomy

The anatomy lives in the design-system graph (`@canonical/design-system`, in
pragma-core) and follows the Side navigation entry of the Pragma
documentation database. The folders follow the block URI tree, as React's
do: each live block has a folder under `common/`, and every part without a
URI of its own lives under the block that owns it.

| Folder | Block | Owns |
|--------|-------|------|
| `SideNavigation.svelte` | `apps.component.side_navigation` | the row of panes, the skip link |
| `common/PrimaryNavigation` | `apps.subcomponent.side_navigation-primary_navigation` | |
| `common/SecondaryNavigation` | `apps.subcomponent.side_navigation-secondary_navigation` | the back button |
| `common/Header` | `apps.subcomponent.side_navigation-header` | `common/CollapseToggle`, the action role |
| `common/Content` | `apps.subcomponent.side_navigation-content` | `common/NavTree`, and the group roles `common/Group` and `common/GroupHeader` |
| `common/ContextSwitcher` | `apps.subcomponent.side_navigation-context_switcher` | `common/ContextualMenuStandIn` |
| `common/Item` | `apps.subcomponent.side_navigation-item` | the `common/Expandable`, `common/Button` and `common/Secondary` variants |
| `common/Footer` | `apps.subcomponent.side_navigation-footer` | |
| `common/Icon` | — | a private stand-in for `global.component.icon`, shared by every part |

SideNavigation.ItemGroup and ContextSwitcher's Field and ItemContent were
retired on 2026-11-28 into roles of Content and ContextSwitcher. A group and
its header carry role classes (`.group`, `.group-header`) styled by
Content. Group headers use muted primary text in its original case, centred
in a 32px row with equal block padding. The context switcher is inset 16px on
both inline edges so its label and field align with the group heading text.
Every group after the first has a 1px muted divider inset 16px on both sides;
empty groups do not count. The
item variants share the item's `ds side-navigation-item` class, told apart
by `data-variant`. An expandable item's children carry no icons.

```
div.ds.side-navigation[data-expanded]        root: a row of panes
├── a.skip-link                               first in DOM order
├── div.ds.side-navigation-primary[data-expanded]   the primary pane
│   ├── header.ds.side-navigation-header      logo, collapse toggle
│   │   └── a.logo (div.logo without a logoUrl)   span.logo-mark (brand) + h1.title
│   ├── div.ds.side-navigation-content[id]    hidden when collapsed
│   │   ├── div.ds.side-navigation-context-switcher   optional, outside the landmark
│   │   └── nav[aria-label]                   scrolls; the primary landmark
│   │       └── div.ds.nav-tree
│   │           └── section.group             repeatable
│   │               ├── hr.divider          after the first group
│   │               ├── span.group-header     optional
│   │               └── ul.list > li.ds.side-navigation-item[data-variant]   rows
│   └── footer.ds.side-navigation-footer      always rendered; rows optional
└── div.ds.side-navigation-secondary[id]      while a secondary variant has opened it
    ├── button.back                           at the small breakpoint and below
    ├── hr.child-divider                       at the small breakpoint and below
    ├── header.ds.side-navigation-header > h2.pane-title   desktop only
    └── div.ds.side-navigation-content > nav[aria-label=title]
```

## Properties

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| `root` | `NavRoot` | — | Its direct children (groups) render as the item list. An entry with `secondary` opens the secondary pane. |
| `contextSwitcher` | `ContextSwitcherProps` | — | Rendered at the top of the content region, before the `<nav>`. |
| `brand` | `Snippet` | — | The logo mark's glyph, seated in the brand-coloured tag. It sits outside the logo link, so a brand that is a link of its own still works. |
| `applicationName` | `string \| Snippet` | — | Shown beside the brand; it names the logo link. |
| `logoUrl` | `string` | first item in `root` that links to a page | The page the logo opens, rendered through `link`. With neither, the logo is not a link. |
| `footerRoot` | `FooterRoot` | — | The footer's rows: leaves and depth-1 expandables. |
| `link` | `Snippet<[LinkAttributes, Snippet]>` | plain `<a>` | Renders navigable rows. Spread the attributes onto your anchor and render the content inside it. |
| `currentUrl` | `string` | — | Resolves the active item (`aria-current="page"`) and opens its branch. |
| `defaultExpanded` | `boolean` | `true` | Initial rail state. Unset, a viewport of 620px or less starts collapsed after mount. |
| `keyboardShortcut` | `boolean` | `true` | Binds Ctrl+B to the collapse toggle. |
| `skipTo` | `string` | `"#main-content"` | Skip-link target. |
| `aria-label` | `string` | `messages.navigation()` | The `<nav>` landmark's name. |
| `messages` | `Partial<SideNavigationMessages>` | English | `skipToContent`, `navigation`, `collapseNavigation`, `expandNavigation`, `collapse`, `expand`, `openMenu`, `closeMenu`, `home`, `back`. |

Other `<div>` attributes pass through to the root.

Content rows (`LeafNavItem`, `ExpandableNavItem`) and footer rows
(`LeafFooterItem`, `ExpandableFooterItem`) have React's fields, with Svelte
names: `class` for `className`, `onclick` for `onClick`, and a `Snippet`
for `slot`. A footer leaf renders as a link when it has a `url` (and
`control` is not `"button"`), as a button when `control` is `"button"` or it
has an `onclick` and no `url`, and as a plain label otherwise.

`ContextSwitcherProps`: `title` (`string | Snippet`), `currentContext`,
`contexts`, `oncontextchange`, `oncreatecontext`, `createContextLabel`
(`string | Snippet`), `open` (bindable), `onopenchange`, `maxWidth`. A
`ContextSwitcherItem` has `key`, `name`, `description` (required), and
optional `url` and `badge` (`Snippet`).

## State and keyboard

- A `SecondaryNavItem` (`key`, `label`, optional `icon`, `secondary:
  { title?, items }`) opens the secondary pane beside the primary one,
  titled after it. The pane follows navigation: a page inside it opens it
  and marks its opener, any other page closes it; activating the opener
  toggles it, and activating any other primary row hides it. Collapsing
  the rail closes it, and expanding the rail reopens the pane holding the
  current page, if any.
- At the small breakpoint (620px) and below, both types of opener show a
  right-pointing chevron and open the same child-page layout in place of the
  primary content and footer. No title is visible. A Back button in primary
  colors takes focus and returns it to the opener; an inset divider separates
  it from the list. Both mobile views use the primary surface. Reopening the
  menu starts at the primary level. Switching context closes the menu.
- The mobile Menu / Close menu button fills the header corner and shares the
  header's resting background. Hover highlights the full button.
- Opened from the keyboard, an expandable item moves focus to its first
  interactive child if one is available.
- The rail is uncontrolled: `defaultExpanded` seeds it and the collapse
  toggle or Ctrl+B flips it. The root's `data-expanded` drives all collapsed
  styling.
- Collapsed, the rail is 48px wide, the content region is hidden and the
  footer shows icons only, each leaf row carrying its label as a tooltip; a
  footer expandable opens as a popover beside the rail, and notification
  badges are shown as dots.
- Expandable rows are native `<details>`: they open and close without
  JavaScript. A branch holding the current location opens, and re-opens
  when navigation moves into it.
- The context switcher's list opens with a click or ArrowDown; ArrowUp,
  ArrowDown, Home and End move between rows; Enter, Space or a click
  selects; Escape closes it and returns focus to the trigger; Tab or a click
  outside closes it.

## Without JavaScript

Links, the skip link and inline `<details>` disclosures work in
server-rendered markup. The small-screen drill-down, collapse
toggle, the Ctrl+B shortcut, the context switcher, the secondary pane's
opener and the small-viewport collapsed start need JavaScript.

## Differences from React

1. **The collapse toggle and the collapsed footer rows have no tooltip.**
   They keep the Tooltip's wrapper markup, and a hidden element gives each
   the tooltip's text as its description.
2. **The context switcher uses a stand-in menu** with ContextualMenu's
   markup and the keyboard basics above, without viewport fitment, the
   portal, type-ahead or hover highlighting. Its `preferredDirections`,
   `distance`, `gutter` and `autoFit` props are not ported.
3. **Icons** render React's Icon markup through a private component that
   carries the Icon stylesheet.

## Gaps

- Tooltips: the collapse toggle's 1s "Collapse"/"Expand" tooltip and the
  collapsed footer rows' 800ms label tooltips.
- ContextualMenu: viewport fitment, the portal, type-ahead, hover highlight.
- Shared with React: the custom tooltip on truncated labels (both use a
  native `title`).
