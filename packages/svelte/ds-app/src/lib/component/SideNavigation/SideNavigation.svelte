<!-- Ported from @canonical/react-ds-app SideNavigation -->

<!--
@component
SideNavigation — full-height application navigation rendered from a WD405
Item tree. Owns its expand/collapse (rail) state — uncontrolled, seeded by
`defaultExpanded` — and wires the header's collapse toggle to the content
region it controls.

Three regions: Header (branding, collapse toggle), Content (the optional
context switcher, then the `<nav>` landmark) and Footer (user profile,
settings and non-navigational actions). The root element is a plain `<div>`
and the component's single *navigation* landmark is the `<nav>`, so screen
readers announce exactly one navigation region; the context switcher is a
`role="menu"` widget and sits before the landmark, not inside it.
`aria-label` is forwarded to the `<nav>` and defaults to "Main navigation".

The primary navigation pane holds the three regions. A content entry with a
`secondary` navigation opens it in a second pane beside the primary one,
titled after the entry (or `secondary.title`) and with a `<nav>` landmark of
its own. The pane follows navigation — a page inside it opens it, any other
page closes it — and activating any other primary row hides it.

The logo links to `logoUrl`, by default the first item in `root` that links
to a page.

A visually hidden "Skip to main content" link is the first element in the
component's DOM order; target it with `skipTo` (default `"#main-content"`).

Routing-agnostic: navigable items render as plain `<a>` elements, which
SvelteKit routes on the client, or through the `link` snippet. The active
item is resolved from `currentUrl`. Links and disclosures work without
JavaScript; the collapse toggle and the context switcher need it.

@example
```svelte
<SideNavigation
  {root}
  {footerRoot}
  currentUrl={page.url.pathname}
  applicationName="MAAS"
>
  {#snippet brand()}<Logo />{/snippet}
</SideNavigation>
```
-->

<script lang="ts">
  import { tick, untrack } from "svelte";
  import type { ContextSwitcherItem } from "./common/ContextSwitcher/types.js";
  import type { DrillDown } from "./common/Item/common/Expandable/types.js";
  import {
    Content,
    Footer,
    Header,
    PrimaryNavigation,
    SecondaryNavigation,
  } from "./common/index.js";
  import { DEFAULT_MESSAGES } from "./constants.js";
  import { useCollapseShortcut } from "./hooks/index.js";
  import { firstPageUrl, secondaryItems, secondaryKeyFor } from "./tree.js";
  import type { SideNavigationProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds side-navigation";

  const smallViewportQuery = "(width <= 620px)";
  const isSmallViewport = (): boolean =>
    window.matchMedia(smallViewportQuery).matches;

  let {
    class: className,
    brand,
    applicationName,
    logoUrl,
    root,
    contextSwitcher,
    footerRoot,
    link,
    currentUrl,
    skipTo = "#main-content",
    defaultExpanded,
    keyboardShortcut = true,
    "aria-label": ariaLabel,
    messages: messagesProp,
    ...rest
  }: SideNavigationProps = $props();

  const contentId = $props.id();
  const secondaryId = `${contentId}-secondary`;
  const messages = $derived({ ...DEFAULT_MESSAGES, ...messagesProp });

  let expanded = $state(untrack(() => defaultExpanded ?? true));
  let drillDown = $state.raw<DrillDown>();

  // Mobile seed: at the small breakpoint and below the expanded state renders as a
  // fullscreen overlay — a takeover, not a rail — so with `defaultExpanded`
  // left unset, a small viewport collapses the rail after mount instead. An
  // explicit `defaultExpanded` always wins. An effect because the server
  // cannot know the viewport: server rendering and hydration stay pure, at
  // the cost of one frame of the expanded rail on a phone.
  $effect(() => {
    if (defaultExpanded !== undefined) return;
    if (isSmallViewport()) expanded = false;
  });

  const handleToggle = () => {
    drillDown = undefined;
    expanded = !expanded;
  };

  $effect(() => {
    const viewport = window.matchMedia(smallViewportQuery);
    const resetOnDesktop = () => {
      if (!viewport.matches) drillDown = undefined;
    };
    viewport.addEventListener("change", resetOnDesktop);
    return () => viewport.removeEventListener("change", resetOnDesktop);
  });

  // The secondary pane showing, by its opener's key. It follows navigation:
  // a page inside a secondary navigation opens that pane, and any other page
  // closes it. Between navigations the opener toggles it. Collapsing the rail
  // closes it, and expanding the rail reopens the pane holding the current
  // page, if any.
  const currentSecondaryKey = $derived(secondaryKeyFor(root, currentUrl));
  let secondaryKey = $state(untrack(() => secondaryKeyFor(root, currentUrl)));
  $effect.pre(() => {
    secondaryKey =
      expanded && !isSmallViewport() ? currentSecondaryKey : undefined;
  });

  // At the small breakpoint and below the pane replaces the primary
  // content, opener included, so focus follows the drill-down: onto the
  // pane's back button when it opens, and back onto its opener when the back
  // button closes it.
  let secondaryBack: HTMLButtonElement | undefined = $state();

  const openDrillDown = async (page: DrillDown) => {
    drillDown = page;
    await tick();
    if (drillDown !== page) return;
    const child = page.fromKeyboard
      ? document
          .getElementById(secondaryId)
          ?.querySelector<HTMLElement>(
            "nav :is(a[href], button:not([disabled]))",
          )
      : undefined;
    (child ?? secondaryBack)?.focus();
  };

  const handleDrillDown = (page: DrillDown) => {
    if (!isSmallViewport()) return false;
    void openDrillDown(page);
    return true;
  };

  const handleSecondaryToggle = async (key: string) => {
    const next = secondaryKey === key ? undefined : key;
    secondaryKey = next;
    if (next !== undefined && isSmallViewport()) {
      await tick();
      secondaryBack?.focus();
    }
  };

  const handleSecondaryBack = async () => {
    if (drillDown) {
      const { opener } = drillDown;
      drillDown = undefined;
      await tick();
      opener.focus();
      return;
    }
    const opener = secondaryKey;
    secondaryKey = undefined;
    if (opener === undefined) return;
    await tick();
    document
      .getElementById(contentId)
      ?.querySelector<HTMLElement>(
        `.ds.side-navigation-item[data-variant="secondary"][data-key="${CSS.escape(opener)}"] > .row`,
      )
      ?.focus();
  };

  // At the small breakpoint and below, switching context closes the menu.
  const contextSwitcherProps = $derived(
    contextSwitcher && {
      ...contextSwitcher,
      oncontextchange: (context: ContextSwitcherItem) => {
        contextSwitcher.oncontextchange?.(context);
        if (isSmallViewport()) expanded = false;
      },
    },
  );

  // Activating any other primary row hides the secondary pane.
  const handleContentClick = (event: MouseEvent) => {
    const row = (event.target as Element).closest("nav .row");
    if (
      row &&
      !row.closest('.ds.side-navigation-item[data-variant="secondary"]')
    ) {
      secondaryKey = undefined;
    }
  };

  const secondaryOpener = $derived(
    secondaryItems(root).find((entry) => entry.key === secondaryKey),
  );

  // Ctrl+B rail-collapse shortcut — on unless `keyboardShortcut` opts out.
  useCollapseShortcut({
    get condition() {
      return keyboardShortcut;
    },
    ontrigger: handleToggle,
  });
</script>

<div class={[componentCssClassName, className]} data-expanded={expanded} {...rest}>
	<!-- Skip navigation, first in DOM order — visually hidden until focused,
	     then jumps keyboard users past the navigation block. -->
	<a class="skip-link" href={skipTo}>{messages.skipToContent()}</a>
	<PrimaryNavigation {expanded}>
		<Header
			{brand}
			{applicationName}
			logoUrl={logoUrl ?? firstPageUrl(root)}
			{link}
			homeLabel={messages.home()}
			{expanded}
			ontoggle={handleToggle}
			collapseControls={contentId}
			collapseToggleMessages={messages}
		/>
		<Content
			id={contentId}
			{root}
			contextSwitcher={contextSwitcherProps}
			{link}
			{currentUrl}
			aria-label={ariaLabel ?? messages.navigation()}
			{secondaryKey}
			{secondaryId}
			onsecondarytoggle={handleSecondaryToggle}
			ondrilldown={handleDrillDown}
			onclick={handleContentClick}
		/>
		<Footer root={footerRoot} {link} {currentUrl} {expanded} ondrilldown={handleDrillDown} />
	</PrimaryNavigation>
	{#if drillDown}
		<SecondaryNavigation
			id={secondaryId}
			title={drillDown.title || messages.back()}
			childRows={drillDown.rows}
			backLabel={messages.back()}
			onback={handleSecondaryBack}
			bind:backElement={secondaryBack}
		/>
	{:else if secondaryOpener}
		<SecondaryNavigation
			id={secondaryId}
			title={secondaryOpener.secondary.title ?? secondaryOpener.label ?? ""}
			root={{ key: secondaryOpener.key, items: secondaryOpener.secondary.items }}
			{link}
			{currentUrl}
			backLabel={messages.back()}
			onback={handleSecondaryBack}
			bind:backElement={secondaryBack}
		/>
	{/if}
</div>
