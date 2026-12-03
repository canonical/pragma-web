# SideNavigation — Component Specification

> **Status:** Aligned with the Side navigation entry of the Pragma
> documentation database (UI Blocks) and its linked Figma styling, for the
> primary and secondary navigation panes, on desktop and at the small
> breakpoint. Open gaps are listed in §6.

---

## Table of Contents

1. [Anatomy](#1-anatomy)
2. [Token Pairings](#2-token-pairings)
3. [Properties](#3-properties)
4. [State Management & Keyboard Navigation](#4-state-management--keyboard-navigation)
5. [Accessibility](#5-accessibility)

---

## 1. Anatomy

The `SideNavigation` is a full-height row of panes: the PrimaryNavigation,
always, and the SecondaryNavigation beside it while a primary row has opened
it. The primary pane partitions its vertical space among three
subcomponents: Header, Content and Footer, each rendered exactly once.
Content grows to fill the remaining space and holds the optional
ContextSwitcher before its `<nav>`; the Footer renders even when empty. The
secondary pane holds a Header with its title, then a Content of its own,
and no Footer.

The component's root element is a plain `<div>` layout container — it is
**not** a landmark. The primary pane's *navigation* landmark is its
Content's `<nav>`; the secondary pane, while open, adds a second one, named
by its title. The header's branding and the footer's actions are
deliberately kept outside it, so assistive technology announces exactly one
navigation region. The regions themselves are semantic elements — Header
renders `<header>` and Footer renders `<footer>`, so the component as a
whole additionally exposes a `banner` and a `contentinfo` landmark; an
application with its own top-level header or footer will have two of
each, which is the accepted trade-off for region-level semantics inside
the rail.

```
div.ds.side-navigation  (row)
├─ a.skip-link  [visually hidden] Skip to main content — first in DOM order
├─ SideNavigation.PrimaryNavigation  div.ds.side-navigation-primary[data-expanded]
└─ SideNavigation.SecondaryNavigation  div.ds.side-navigation-secondary  (0..1)
     ├─ header.ds.side-navigation-header > h2.pane-title
     └─ div.ds.side-navigation-content > nav[aria-label=title]

PrimaryNavigation:
┌─────────────────────────────────────────┐ ─┐
│  SideNavigation.Header                  │  │ required
│  ┌─────────────┐         ┌────────────┐ │  │
│  │ logo: mark +│         │  collapse  │ │  │
│  │  app name   │         │   toggle   │ │  │
│  └─────────────┘         └────────────┘ │  │
│  flex-start                  flex-end   │  │
├─────────────────────────────────────────┤ ─┤
│  SideNavigation.Content   <div>         │  │ required · flex: 1 · overflow: auto
│  ┌─────────────────────────────────────┐│  │
│  │ ContextSwitcher <div>               ││  │ optional · NOT a landmark
│  └─────────────────────────────────────┘│  │
│  ┌─────────────────────────────────────┐│  │
│  │ <nav>                               ││  │
│  │  ├─ group (first: no divider)       ││  │
│  │  │   └─ side-navigation-item ...    ││  │
│  │  └─ group                           ││  │
│  │      ├─ hr.divider                  ││  │
│  │      └─ side-navigation-item ...    ││  │
│  └─────────────────────────────────────┘│  │
├─────────────────────────────────────────┤ ─┤
│  SideNavigation.Footer                  │  │ required · may be empty
│  ┌─────────────────────────────────────┐│  │
│  │ nav item list                       ││  │
│  │  ├─ side-navigation-item            ││  │
│  │  └─ ...                             ││  │
│  └─────────────────────────────────────┘│  │
└─────────────────────────────────────────┘ ─┘
```

### Region semantics

Each region has a fixed element and vocabulary. These constraints are
deliberate and enforced by the component API:

| Region  | Element    | Vocabulary                                                                 | Explicitly excluded |
|---------|------------|-----------------------------------------------------------------------------|---------------------|
| Header  | `<header>` | logo (brand mark + application name, a link to `logoUrl`), `CollapseToggle` | navigation rows     |
| Content | `<div>` region holding the ContextSwitcher, then the `<nav>` | — | — |
| ContextSwitcher | plain `<div>` inside Content, before the `<nav>` (not a landmark) | `ContextSwitcherProps` — title, contexts, callbacks | navigation rows; rendered content inside the `<nav>` |
| Content's `<nav>` | `<nav>`    | `Item` (link or plain label), `ItemExpandable`, `ItemSecondary` (opens the secondary pane), `Group` (with its `hr.divider` and `GroupHeader`) | action `<button>` rows — actions are Footer's job |
| SecondaryNavigation's `<nav>` | `<nav>` | `Item` (link or plain label), `Group` | icons, expandables, secondary openers |
| Footer  | `<footer>` | `Item` (link), `ItemButton`, free-form `footerRoot` (leaves + depth-1 expandables, buttons via `control`) | expandables deeper than one level |

**Strict Content vocabulary.** Content rows are links (rendered through
`LinkComponent`, default `"a"`) or plain non-navigable labels. Interactive,
non-navigational controls — buttons, toggles — belong exclusively to the
Footer. Keeping "navigate here" and "do this action" in separate regions
prevents screen-reader users from conflating them inside the navigation
landmark. A toggle-style row is composed with `ItemButton` whose `slot`
renders the control. The one `<button>` row in Content is `ItemSecondary`,
a disclosure like `ItemExpandable`'s `<summary>`: it reveals more
navigation rather than performing an action.

**Every group but the first starts with a divider.** Each `Group` after
the first opens with an `hr.divider`, per SideNavigation.ItemGroup: a
`color.border.muted` rule centred in a `dimension.200`-tall band, inset
`dimension.200` on both sides. The band spaces adjacent groups; empty groups render
nothing and do not count.

**The ContextSwitcher sits in Content, before the `<nav>`.** The switcher
is a select-like widget (`role="menu"` popup), not navigation — so it
renders in its own plain `<div>` **inside Content, before the `<nav>`
landmark, not inside it**, and scrolls with the navigation. Screen readers traversing "Main navigation" never encounter a
menu widget mid-nav. Its rows keep the APG menu pattern (`role="menuitem"`
divs), which is why a context entry carries its `url` as **data** that
rides through `onContextChange` for the consumer's router — there is no
render target for a `LinkComponent` inside a `role="menu"`. It hides with
Content when the rail collapses (its rows are label-driven and unviable
icon-only).

### Subcomponents

Every subcomponent is **private**
(`cs:react.component.subcomponent_export_api`): none carries a
dot-static export or a named export — not the panes
(`PrimaryNavigation`, `SecondaryNavigation`), not the regions (`Header`,
`ContextSwitcher`, `Content`, `Footer`) and not the row-level components
(`Item`, `ItemExpandable`, `ItemSecondary`, `Group`, `GroupHeader`,
`ItemButton`, `CollapseToggle`). All render exclusively from data (`root`, `footerRoot`,
`contextSwitcher`); there is no public surface to compose
them by hand.

### Anatomy files

| Component                    | URI                                              | File |
|------------------------------|--------------------------------------------------|------|
| `SideNavigation`             | `apps.component.side_navigation`               | [SideNavigation.anatomy.yaml](./SideNavigation.anatomy.yaml) |
| `SideNavigation.PrimaryNavigation` | `apps.subcomponent.side_navigation-primary_navigation` | [PrimaryNavigation.anatomy.yaml](./common/PrimaryNavigation/PrimaryNavigation.anatomy.yaml) |
| `SideNavigation.SecondaryNavigation` | `apps.subcomponent.side_navigation-secondary_navigation` | [SecondaryNavigation.anatomy.yaml](./common/SecondaryNavigation/SecondaryNavigation.anatomy.yaml) |
| `SideNavigation.Header`      | `apps.subcomponent.side_navigation-header`     | [Header.anatomy.yaml](./common/Header/Header.anatomy.yaml) |
| `SideNavigation.Content`     | `apps.subcomponent.side_navigation-content`    | [Content.anatomy.yaml](./common/Content/Content.anatomy.yaml) |
| `SideNavigation.Footer`      | `apps.subcomponent.side_navigation-footer`     | [Footer.anatomy.yaml](./common/Footer/Footer.anatomy.yaml) |
| `SideNavigation.CollapseToggle` | `apps.subcomponent.side_navigation-collapse_toggle` | [CollapseToggle.anatomy.yaml](./common/CollapseToggle/CollapseToggle.anatomy.yaml) |
| `SideNavigation.ContextSwitcher` | `apps.subcomponent.side_navigation-context_switcher` | [ContextSwitcher.anatomy.yaml](./common/ContextSwitcher/ContextSwitcher.anatomy.yaml) |
| `SideNavigation.Group`       | `apps.subcomponent.side_navigation-item_group` | [Group.anatomy.yaml](./common/Group/Group.anatomy.yaml) |
| `SideNavigation.GroupHeader` | `apps.subcomponent.side_navigation-group_header` | [GroupHeader.anatomy.yaml](./common/GroupHeader/GroupHeader.anatomy.yaml) |
| `SideNavigation.Item`        | `apps.subcomponent.side_navigation-item`       | [Item.anatomy.yaml](./common/Item/Item.anatomy.yaml) |
| `SideNavigation.ItemButton`  | `apps.subcomponent.side_navigation-item_button` | [ItemButton.anatomy.yaml](./common/ItemButton/ItemButton.anatomy.yaml) |
| `SideNavigation.ItemExpandable` | `apps.subcomponent.side_navigation-item_expandable` | [ItemExpandable.anatomy.yaml](./common/ItemExpandable/ItemExpandable.anatomy.yaml) |
| `SideNavigation.ItemSecondary` | `apps.subcomponent.side_navigation-item` | [ItemSecondary.anatomy.yaml](./common/ItemSecondary/ItemSecondary.anatomy.yaml) |

`GroupHeader` is a semantic divider — it carries no tooltip and has no
standalone interactive story; its rendering is covered by the grouped
stories.

### Layout constraints

**Container (the primary pane)**

| Property               | Value            | Notes                                       |
|------------------------|------------------|---------------------------------------------|
| `size.height`          | `fill`           | Occupies 100% of parent height              |
| `size.width`           | `240px`          | `48px` collapsed                            |
| `layout.type`          | `flex`, column   | Header and Footer do not shrink             |
| `layout.overflow`      | `hidden`         | `visible` collapsed, for the footer popovers |

**Header**

| Property                  | Value                          | Notes                                             |
|---------------------------|--------------------------------|---------------------------------------------------|
| `layout.type`             | `flex`, row                    | Logo at the start, collapse toggle at the end     |
| `layout.align`            | `flex-start`                   | Both top-aligned                                  |
| `spacing.internal`        | `0 dimension.200 dimension.150 13px` | 13px centres the 22px mark in the 48px rail |
| logo mark                 | `22px` × `dimension.500`       | `color.background.logo` tag holding `brand`       |
| service name              | `typography.heading.4`         | `dimension.225` from the top; truncates           |
| collapse toggle           | `dimension.400` square         | `dimension.150` from the top                      |

**Content**

| Property                  | Value  | Notes                                                                                    |
|---------------------------|--------|-----------------------------------------------------------------------------------------|
| `layout.flex`             | `1`    | Grows to fill space between header and footer                                            |
| `spacing.internal.block.start` | `dimension.100` |                                                                             |
| `<nav>` `layout.overflow` | `auto` | The nav scrolls on its own, below the fixed context switcher                             |
| overflow lines            | `1.75rem` fades | With a 2px `color.border.muted` rule; only while there is content to scroll to  |
| prop: `root`              | `NavRoot` | Root whose direct children (groups) are rendered as the content entries  |

**Rows (Item, ItemExpandable, ItemButton)**

| Property | Value | Notes |
|----------|-------|-------|
| `spacing.internal` | `dimension.050 dimension.300 dimension.050 dimension.200` | Height follows the label's line height |
| `spacing.gap` | `dimension.100` | Between icon, label and trailing slot |
| icon wrapper | `dimension.300` tall | Rendered only when the item has an icon |
| active | `color.foreground.navigation.primary.active` | Plus a `dimension.stroke.thickness.large` `color.border.highlighted` inline-start accent |
| expandable children | labels at `dimension.500` | Aligned with the parent's label past its icon |

**Group header and context switcher**

| Property | Value | Notes |
|----------|-------|-------|
| group header | `typography.text.primary`, `color.text.muted` | Inset `dimension.050 dimension.200 dimension.100 dimension.500`; truncates |
| context switcher | inset `dimension.050 dimension.200 dimension.200 dimension.500` | Caption in `typography.text.primary`, `dimension.100` above the dropdown |

**Footer**

| Property | Value | Notes |
|----------|-------|-------|
| `spacing.internal.block` | `dimension.100` | |
| prop: `root` | `FooterRoot` | The footer's own flat data surface (leaves + depth-1 expandables); root not rendered, only its items |

---

## 2. Token Pairings

### ADR-T01 — Background colors · *Approved*

| Token | Applied to | Notes |
|-------|-----------|-------|
| `color.foreground.navigation.primary.$root` | First-level navigation background | Active background |
| `color.foreground.navigation.secondary.$root` | Second-level navigation background | **Noted — not used until the secondary pane lands** |
| `color.background.logo.$root` | The logo mark's tag | |

### ADR-T02 — Borders and dividers · *Approved*

| Token | Applied to |
|-------|-----------|
| `color.border.muted.$root` | Group dividers and the overflow lines under the header and above the footer |
| `color.border.highlighted.$root` | The active item's inline-start accent |

### ADR-T03 — Text color · *Approved*

| Token | Applied to |
|-------|-----------|
| `color.text.$root` | All navigation item labels |

### ADR-T04 — Icon color · *Approved*

| Token | Applied to |
|-------|-----------|
| `color.icon.$root` | Icons rendered within navigation items |

### ADR-T05 — Typography · *Approved*

| Token | Applied to |
|-------|-----------|
| `typography.text.primary.$root` | Navigation item text, group headers, the context switcher caption |
| `typography.heading.4.$root` | The application name in the header |

---

## 3. Properties

### Consumption pattern

One blessed way to consume a `SideNavigation`: **data-driven**. Pass props
on the component itself (`brand`, `root`, `contextSwitcher`, `footerRoot`,
…) and it builds all three regions in DOM order. There are no
dot-static exports — every subcomponent is private (§1) — so region- or
row-level composition by hand is not part of the API.

There is no JSX escape hatch into a semantic region — hand-authored
children bypass the strict vocabulary, lose the DS wiring (active
resolution, keyboard traversal, branch expansion) and cannot be correctly
authored from the private surface, so the API carries no children props at
all.

### `SideNavigation`

| Prop | Type | Default | Notes |
|------|------|---------|-------|
| `root` | `NavRoot` | — | WD405 root; its direct children (groups) render as the item list. An entry with `secondary` opens the secondary pane (see below). |
| `contextSwitcher` | `ContextSwitcherProps` | — | Typed props for the switcher, rendered inside Content before the `<nav>` landmark (outside it). Omitted renders none. |
| `brand` | `ReactNode` | — | The logo mark's glyph, seated in the brand-coloured tag. It sits outside the logo link, so a brand that is a link of its own still works. |
| `applicationName` | `ReactNode` | — | Application name shown beside the mark; it names the logo link. |
| `logoUrl` | `string` | first item in `root` that links to a page | The page the logo opens, rendered through `LinkComponent`. The link carries the application name (or `messages.home`, visually hidden) and stretches over the whole logo. With neither, the logo is not a link. |
| `footerRoot` | `FooterRoot` | — | The footer's only data surface: free-form leaves + depth-1 expandables, rendered as the footer's rows. Empty/omitted renders an empty `<footer>`. |
| `LinkComponent` | `ComponentType<LinkComponentProps> \| "a"` | `"a"` | Renders navigable items; pass a router `Link` for client-side navigation. |
| `currentUrl` | `string` | — | Live location; resolves the active item (`aria-current="page"`) and expands its branch. |
| `defaultExpanded` | `boolean` | `true` | Initial rail state; see §4. |
| `keyboardShortcut` | `boolean` | `true` | Binds the Ctrl+B collapse shortcut (§4); pass `false` to opt out. |
| `skipTo` | `string` | `"#main-content"` | Skip-link target; see §5. |
| `aria-label` | `string` | `"Main navigation"` | Forwarded to Content's `<nav>`. |
| `messages` | `Partial<SideNavigationMessages>` | English text | The built-in text, one function per string, for translation: `skipToContent`, `navigation` (the `<nav>` name when no `aria-label` is given), and the collapse toggle's `collapseNavigation`, `expandNavigation` (accessible names), `collapse`, `expand` (tooltips), `openMenu` and `closeMenu` (its text at 620px and below), and `back` (the secondary pane's back button at 620px and below). Any message left out keeps its default. |

The remaining native `<div>` attributes (`id`, `data-*`, `style`, …) pass
through to the root.

### Secondary navigation — `SecondaryNavItem`

A content entry with a `secondary` field opens the secondary navigation
pane instead of linking or expanding. It has no `url` and no `slot` (its
end slot is a right-pointing chevron), and needs a `key`: the open pane is
tracked by it.

| Field | Type | Notes |
|-------|------|-------|
| `key` | `string` | Required — identity of the opener and its pane. |
| `label` | `string` | The opener's text, and the pane's title by default. |
| `icon` | `IconName` | Leading icon on the opener. |
| `secondary.title` | `string` | The pane's title and landmark name, when the content is better named by its nature (e.g. "Account settings" under a username). |
| `secondary.items` | `SecondaryNavGroup[]` | Groups (`key`, optional `label`) of `SecondaryNavLeaf` rows: links or labels, with no icons and no children. |

### Footer rows — `LeafFooterItem` / `ExpandableFooterItem` / `FooterItem`

Footer rows are free-form — the component supplies no closed vocabulary,
default labels, or icons. A certificate-user application, for instance,
composes the `certificate` icon and omits the logout item itself. The type
split mirrors the content tree's (`LeafNavItem`/`ExpandableNavItem`/`NavItem`):
`FooterItem` is the union of a leaf row and a depth-1 expandable; every
footer row flows through the single `footerRoot` surface.

**`LeafFooterItem`** (leaf — link, action, or plain label):

| Field | Type | Notes |
|-------|------|-------|
| `label` | `string` | Required — display text. |
| `icon` | `IconName` | Leading icon (start slot), by ds-assets icon name. |
| `url` | `string` | Navigable footer items render as links (active when the row is the current location). |
| `control` | `"link" \| "button"` | Defaults to `"link"` when `url` is set, `"button"` otherwise. |
| `onClick` | `() => void` | For action rows. |
| `slot` | `ReactNode` | Trailing content (e.g. unread-count badge). |

Three-way dispatch: a `url` (with `control` not `"button"`) renders as a
link; an action (`control: "button"`, or `onClick` with no `url`) renders
as a button; anything else — a label-only row like a logged-in username —
renders as a plain non-navigable label, never as an inert `<button>`
announced as an action that does nothing.

**`ExpandableFooterItem`** (disclosure — mirrors `ExpandableNavItem`): no
`url`/`control`/`onClick` (an expandable row is neither a page nor an
action) and no `slot` (the end slot is the disclosure caret). Carries
`label`, optional `icon`, and required `items: LeafFooterItem[]` — depth 1,
children are always leaves. A leaf child matching `currentUrl` is marked
active and its parent opens (seeded; re-opened on navigation by the
disclosure's one-way sync). Label-only children never match an unset
`currentUrl` — only a `url`-bearing child can seed its parent open.

### `ContextSwitcherItem`

Context entries are free-form. `url` is data polymorphism: selecting a
url'd context fires `onContextChange` with it aboard for the consumer's
router to handle (the menu's APG constraint — every row is a
`role="menuitem"` div — means there is no render target for a
`LinkComponent` inside the popup; the consumer's callback is the custom
router adapter).

| Field | Type | Notes |
|-------|------|-------|
| `key` | `string` | Required — list identity and selection matching. |
| `name` | `string` | Required — shown in the dropdown field when current. |
| `url` | `string` | Rides through `onContextChange`; the consumer routes. Omitted, the context stays a pure action. |
| `description` | `string` | Required — supporting text under the name in the list. |
| `badge` | `ReactNode` | Trailing badge (dynamic/actionable information). |

---

## 4. State Management & Keyboard Navigation

### Rail collapse

`SideNavigation` owns its expand/collapse (rail) state. It is uncontrolled —
seeded by `defaultExpanded` and flipped by the Header's `CollapseToggle`.
The root carries `data-expanded` (`"true"`/`"false"`) — the single source
of truth for the rail state; all collapsed styling keys off the attribute,
never a class. A controlled
`expanded`/`onExpandedChange` circuit is not part of the official API.

Collapsed, the rail narrows to 48px and Content is hidden entirely — icons
are not guaranteed on every item, and icon-only navigation is poor UX. The
header shows the logo mark only, with the collapse toggle stacked below it
(the application name stays in the accessibility tree, visually hidden, so
the logo link keeps its name). The footer stays visible, degraded to
**icon-only** (labels and trailing slots hidden); each top-level leaf row
then names itself in a tooltip shown after 800ms on hover and keyboard
focus.

**The collapse animates.** The width change transitions over
`--motion-duration-medium` (0.25s, `ease-in-out`). The resize reads as motion rather than a jump, and it honours reduced
motion for free: the motion tokens are zeroed under
`prefers-reduced-motion: reduce` by `@canonical/styles`, so the
transition collapses to an instant swap there. (The caret's rotation and
the hover background swap are separate: the caret animates per the spec,
the hover swap is instant.)

**Popovers in the collapsed rail.** Any `ItemExpandable` that renders in
the collapsed rail — a footer expandable today (`footerRoot` rows);
Content's, if it ever shows collapsed — degrades its sub-items into a
floating **popover on the
inline-end** of the rail, and the popover's rows keep their **visible
labels**. This is collapsed-only behaviour: expanded, the disclosure stays
inline exactly as always. The disclosure is a native
`<details>`/`<summary>` element (no `role` or `aria-expanded` authored; the
element supplies correct disclosure semantics unscripted), and the popover
is purely CSS — the tree stays in the DOM, and Tab reaches the panel's
links from the summary. There is deliberately no Esc-close or
outside-click dismissal: native `<details>` keeps Tab navigation viable,
which is the requirement.

**Overflow handling — CSS anchor positioning.** Each summary carries a
unique `anchor-name` (generated per instance) and its panel is
`position-anchor`ed to it; where the feature is available (Baseline 2026 —
Chrome/Edge 125+, Safari 26+, Firefox 147+; ~86% global), a
`position-try-fallbacks: flip-block` fallback flips the panel **above**
its trigger when it would overflow the viewport — browser-measured, so it
moves up by exactly the space it needs plus the 0.5rem gap, with a
viewport-height cap (`max-block-size` + internal scroll) for panels taller
than both sides. Browsers without the feature keep the static
top-anchored panel (current absolute positioning) — `@supports`-gated, no
JS anywhere.

### Keyboard shortcut — Ctrl+B

The rail-collapse keyboard shortcut is **Ctrl+B**. It is **on by default**
(`keyboardShortcut`, default `true`); pass `false` to opt out.

### Selection & active state

The active item is resolved from `currentUrl` and marked
`aria-current="page"` (with `data-active` on its row); when the active item
is a sub-item under an `ItemExpandable`, it is highlighted under its
automatically expanded parent. Keep `currentUrl` in sync with the consumer's
router so active state tracks navigation.

### Secondary pane

One secondary pane shows at a time, tracked by its opener's `key`. It
follows navigation: when `currentUrl` is a page inside an entry's secondary
navigation, that pane opens (and its opener takes the active accent); when
`currentUrl` moves to any other page, the pane closes. Between navigations,
activating an opener toggles its pane, and activating any other primary
row hides it. The pane cannot be collapsed on its own: collapsing the rail
closes it, and expanding the rail reopens the pane holding the current
page, if any. The opener is a disclosure button: `aria-expanded` follows
the pane, and `aria-controls` points at it while it shows.

### Responsive behaviour

At the small breakpoint (**620px**) and below, the rail stops being a rail:
expanded, it takes over the full screen as a fixed overlay until
dismissed; collapsed, the header shows and the body is hidden. The
collapse toggle reads "Menu" / "Close menu".

The menu drills down into children. Every content item with children
shows a right-pointing chevron, whether it expands inline or opens the
secondary pane on desktop, and both open a page of their children within
the menu, under the header:

- **An expandable item** opens in place: everything else in the content,
  the context switcher and the footer hide, and the item's own row stays
  on top as the way back, its chevron pointing left. Purely CSS (`:has()`
  over the open `<details>`); footer expandables keep their inline
  disclosure. A branch holding the current page starts open, so the menu
  opens on its page.
- **A secondary opener** shows the secondary pane in place of the primary
  content and footer, under a back button with a left-pointing chevron
  (`messages.back`, "Back"). Opening the pane moves focus to the back
  button; the back button closes the pane and returns focus to its
  opener.

Switching context closes the menu.

Because the expanded state is a fullscreen takeover on a small viewport,
`defaultExpanded` left unset does not keep the desktop default there: the
component collapses the rail after mount on a small viewport (a
`matchMedia` seed). An explicit `defaultExpanded` always wins, on every
viewport. The seed runs post-mount on purpose — the server cannot know
the viewport, so SSR and hydration stay pure; the cost is one frame of
the expanded rail on a phone before the flip.

---

## 5. Accessibility

### Navigation landmarks

The primary pane renders one `navigation` landmark: its Content's `<nav>`,
labelled `"Main navigation"` by default and overridable via `aria-label`.
While open, the secondary pane adds a second, distinctly named by the
pane's title. The root is a plain `<div>` — deliberately not an `<aside>`
and not a landmark of its own — so screen readers announce the navigation
regions rather than nested or competing landmarks. Branding (Header) and
actions (Footer) sit outside the landmarks by design.

### Skip navigation

A visually hidden **"Skip to main content"** link is the **first focusable
element in the component's DOM order**. Hidden until keyboard focus (then
overlaid on the rail), it jumps to the `skipTo` target — default
`#main-content`, the conventional id for the application's `<main>` region —
letting keyboard users bypass the entire navigation block with one Tab +
Enter.

### Landmark vocabulary discipline

- Content is **strictly navigational**: links and disclosures (expandable
  items and secondary openers) only. No action `<button>` rows —
  non-navigational actions live in the Footer,
  outside the landmark, so the landmark's contents always read as
  destinations.
- Expandable items use native `<details>`/`<summary>`: the browser supplies
  the disclosure role and expanded state, correctly, without script.
  Opened from the keyboard, an expandable item moves focus to its first
  child row.
- The active item carries `aria-current="page"`.
- The collapse toggle's `aria-controls` points at the content region it
  controls.

### Focus order

Focus moves skip link → header (logo → collapse toggle) → context
switcher → content items top-to-bottom → footer items top-to-bottom →
the secondary pane's items, matching DOM order.

---

## 6. Deliberate exclusions

- **No action buttons in Content** — action rows live in the Footer only;
  the secondary opener is a disclosure (§1, §5).
- **No navigation content when collapsed (for now)** — Content hides; the
  footer stays, icon-only, with `ItemExpandable` sub-items degrading into
  an inline-end popover (§4).
- **No popover dismissal keys** — the collapsed popover is a native
  `<details>` disclosure: no Esc-close, no outside-click dismissal; Tab
  navigation stays viable (§4).
- **No `GroupHeader` interactive story or tooltip** — semantic divider,
  covered by the grouped stories (§1).
- **No controlled expansion circuit** — uncontrolled only, pending design.
- **No custom tooltip on truncated labels** — item labels, group headers
  and the context switcher caption truncate with a native `title`
  fallback, not the documented 800ms tooltip.
- **No single-page drill-down guarantee** — opening an expandable item on the
  small-screen menu does not close another one left open; both pages
  stack (§4).
