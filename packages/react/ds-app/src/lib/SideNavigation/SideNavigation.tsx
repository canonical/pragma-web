import type React from "react";
import { useCallback, useEffect, useId, useState } from "react";
import {
  Content,
  Footer,
  Header,
  PrimaryNavigation,
  SecondaryNavigation,
} from "./common/index.js";
import { DEFAULT_MESSAGES } from "./constants.js";
import { useCollapseShortcut } from "./hooks/useCollapseShortcut/index.js";
import { firstPageUrl, secondaryItems, secondaryKeyFor } from "./tree.js";
import type { SideNavigationProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds side-navigation";

/**
 * SideNavigation — full-height application navigation rendered from a WD405
 * Item tree. Owns its expand/collapse (rail) state — uncontrolled, seeded by
 * `defaultExpanded` — and wires the header's collapse toggle to the content
 * region it controls.
 *
 * Three regions: Header (branding, collapse toggle), Content (the
 * optional ContextSwitcher, then the main `<nav>` landmark) and Footer
 * (user profile, settings and non-navigational actions). The context
 * switcher is a `role="menu"` select-like widget — not navigation — so it
 * sits before the landmark, not inside it, and hides with Content when
 * collapsed. The root element is a plain `<div>` and the component's
 * single *navigation* landmark is Content's `<nav>`, so screen readers
 * announce exactly one navigation region; the regions themselves are
 * `<header>`/`<footer>` elements, which additionally expose
 * banner/contentinfo landmarks. The footer always renders, empty without
 * `footerRoot`. `aria-label` is forwarded to the `<nav>` and defaults to
 * `"Main navigation"`.
 *
 * The primary navigation pane holds the three regions. A content entry with
 * a `secondary` navigation opens it in a second pane beside the primary
 * one, titled after the entry (or `secondary.title`) and with a `<nav>`
 * landmark of its own. The pane follows navigation — a page inside it opens
 * it, any other page closes it — and activating any other primary row
 * hides it.
 *
 * The logo links to `logoUrl`, by default the first item in `root` that
 * links to a page.
 *
 * A visually hidden "Skip to main content" link is the first element in the
 * component's DOM order, so keyboard users can bypass the navigation block;
 * target it with `skipTo` (default `"#main-content"`).
 *
 * Routing-agnostic: navigable items render via `LinkComponent` (default `"a"`);
 * pass a router `Link` to integrate client-side navigation. The active item is
 * resolved from `currentUrl`.
 *
 * Consumption pattern: data-driven only. Pass props and all three regions
 * build; row-level and region components are private
 * (`cs:react.component.subcomponent_export_api` — no dot-static exports),
 * and render exclusively from data.
 *
 * @implements ds:apps.component.side_navigation
 */
const SideNavigation = ({
  className,
  brand,
  applicationName,
  logoUrl,
  root,
  contextSwitcher,
  footerRoot,
  LinkComponent = "a",
  currentUrl,
  skipTo = "#main-content",
  defaultExpanded: defaultExpandedProp,
  keyboardShortcut = true,
  "aria-label": ariaLabel,
  messages: messagesProp,
  ...props
}: SideNavigationProps): React.ReactElement => {
  const contentId = useId();
  const secondaryId = useId();
  const messages = { ...DEFAULT_MESSAGES, ...messagesProp };

  const [expanded, setExpanded] = useState(defaultExpandedProp ?? true);

  // Mobile seed: at the small breakpoint and below, the
  // expanded state renders as a fullscreen fixed overlay — a takeover, not a
  // rail — so with `defaultExpanded` left unset (desktop default `true`), a
  // small viewport collapses the rail after mount instead. An explicit
  // `defaultExpanded` always wins, on every viewport. Post-mount on purpose:
  // the server cannot know the viewport, so SSR/hydration stay pure — the
  // cost is one frame of the expanded rail on a phone before the flip.
  useEffect(() => {
    if (defaultExpandedProp !== undefined) return;
    if (window.matchMedia("(width <= 620px)").matches) setExpanded(false);
  }, [defaultExpandedProp]);

  const handleToggle = useCallback(() => {
    setExpanded((current) => !current);
  }, []);

  // The secondary pane showing, by its opener's key. It follows navigation:
  // a page inside a secondary navigation opens that pane, and any other page
  // closes it. Between navigations the opener toggles it. Collapsing the rail
  // closes it, and expanding the rail reopens the pane holding the current
  // page, if any.
  const currentSecondaryKey = secondaryKeyFor(root, currentUrl);
  const [secondaryKey, setSecondaryKey] = useState(currentSecondaryKey);
  useEffect(() => {
    setSecondaryKey(expanded ? currentSecondaryKey : undefined);
  }, [expanded, currentSecondaryKey]);

  const handleSecondaryToggle = useCallback((key: string) => {
    setSecondaryKey((current) => (current === key ? undefined : key));
  }, []);

  // Activating any other primary row hides the secondary pane.
  const handleContentClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const row = (event.target as Element).closest("nav .row");
      if (row && !row.closest(".ds.side-navigation-item-secondary")) {
        setSecondaryKey(undefined);
      }
    },
    [],
  );

  const secondaryOpener = secondaryItems(root).find(
    (entry) => entry.key === secondaryKey,
  );

  // Ctrl+B rail-collapse shortcut — on unless
  // `keyboardShortcut` opts out. See hooks/useCollapseShortcut.
  useCollapseShortcut({ condition: keyboardShortcut, onTrigger: handleToggle });

  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      data-expanded={expanded}
      {...props}
    >
      {/* Skip navigation, first in DOM order — visually hidden until focused,
          then jumps keyboard users past the navigation block. */}
      <a className="skip-link" href={skipTo}>
        {messages.skipToContent()}
      </a>
      <PrimaryNavigation expanded={expanded}>
        <Header
          brand={brand}
          applicationName={applicationName}
          logoUrl={logoUrl ?? firstPageUrl(root)}
          LinkComponent={LinkComponent}
          homeLabel={messages.home()}
          expanded={expanded}
          onToggle={handleToggle}
          collapseControls={contentId}
          collapseToggleMessages={messages}
        />
        <Content
          id={contentId}
          root={root}
          contextSwitcher={contextSwitcher}
          LinkComponent={LinkComponent}
          currentUrl={currentUrl}
          aria-label={ariaLabel ?? messages.navigation()}
          secondaryKey={secondaryKey}
          secondaryId={secondaryId}
          onSecondaryToggle={handleSecondaryToggle}
          onClick={handleContentClick}
        />
        <Footer
          root={footerRoot}
          LinkComponent={LinkComponent}
          currentUrl={currentUrl}
          expanded={expanded}
        />
      </PrimaryNavigation>
      {secondaryOpener ? (
        <SecondaryNavigation
          id={secondaryId}
          title={secondaryOpener.secondary.title ?? secondaryOpener.label ?? ""}
          root={{
            key: secondaryOpener.key,
            items: secondaryOpener.secondary.items,
          }}
          LinkComponent={LinkComponent}
          currentUrl={currentUrl}
        />
      ) : null}
    </div>
  );
};

export default SideNavigation;
