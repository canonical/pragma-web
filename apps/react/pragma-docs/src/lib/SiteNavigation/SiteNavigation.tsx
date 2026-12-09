import { CommandPalette } from "@canonical/prism";
import {
  type LinkComponentProps,
  type NavItem,
  SideNavigation,
} from "@canonical/react-ds-app";
import { usePreferredShortcuts } from "@canonical/react-hooks";
import { Link, useRouter, useRouterState } from "@canonical/router-react";
import {
  type ComponentProps,
  type ComponentType,
  createContext,
  type ReactElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRelayEnvironment } from "react-relay";
import type { SiteRouteMeta } from "../../routes.js";
import {
  type ComponentLink,
  componentNavItems,
  loadComponentNavigation,
} from "./componentNavigation.js";
import type { Destination, SiteNavigationProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "site-navigation";

/** The design-system icon for each lens, by its list route. */
const lensIcons: Readonly<Record<string, NavItem["icon"]>> = {
  home: "home",
  components: "applications",
  definitions: "folder",
  standards: "book",
  journeys: "map",
  guides: "file",
};

/** The router's `Link` over route names the navigation reads at runtime. */
const RouteLink = Link as unknown as ComponentType<
  Omit<Destination, "lens"> & Omit<ComponentProps<"a">, "href">
>;

interface NavigationState {
  /** Where each navigation address leads. */
  readonly destinations: ReadonlyMap<string, Destination>;
  /** The list route of the lens the current page belongs to. */
  readonly currentLens: string | undefined;
}

const NavigationContext = createContext<NavigationState>({
  destinations: new Map(),
  currentLens: undefined,
});

/**
 * SideNavigation's link: the site router's `Link` for every address the
 * navigation knows, so a click is a client-side navigation. A lens keeps
 * Prism's marks: `aria-current="page"` on its list page and `"true"` on its
 * other pages, and its key through `aria-keyshortcuts`, which keeps the key
 * discoverable now that no hint is drawn beside the row. A section header
 * also states whether its section is the open one, through `aria-expanded`.
 */
function NavigationLink({
  href = "",
  "aria-current": ariaCurrent,
  ...props
}: LinkComponentProps): ReactElement {
  const { destinations, currentLens } = useContext(NavigationContext);
  const pathname = useRouterState(({ location }) => location.pathname);
  const destination = destinations.get(href);
  if (!destination) {
    return <a aria-current={ariaCurrent} href={href} {...props} />;
  }

  const { lens, open, ...route } = destination;
  const marked = ariaCurrent || (lens && route.to === currentLens);
  return (
    <RouteLink
      {...route}
      {...props}
      aria-current={marked ? (href === pathname ? "page" : "true") : undefined}
      aria-expanded={open}
      aria-keyshortcuts={lens?.shortcut}
    />
  );
}

/** Loads the component index once the reader is in the Components lens. */
function ComponentIndexLoader({
  onLoad,
}: {
  readonly onLoad: (links: readonly ComponentLink[]) => void;
}): null {
  const environment = useRelayEnvironment();
  useEffect(() => {
    const controller = new AbortController();
    loadComponentNavigation(environment, controller.signal).then(
      (links) => {
        if (!controller.signal.aborted) onLoad(links);
      },
      () => undefined,
    );
    return () => controller.abort();
  }, [environment, onLoad]);
  return null;
}

/** Whether a key press may open a lens, as Prism's own navigation decides. */
const isShortcutKey = (event: KeyboardEvent): boolean => {
  const { target } = event;
  return !(
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.isComposing ||
    event.repeat ||
    (target instanceof HTMLElement &&
      (target.isContentEditable ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement))
  );
};

const mobileQuery = "(width < 620px)";
const subscribeMobile = (notify: () => void): (() => void) => {
  const query = window.matchMedia(mobileQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const isMobile = (): boolean => window.matchMedia(mobileQuery).matches;
const isServerMobile = (): boolean => false;

/** Classes on the section rows, which the accordion's layout keys on. */
const SECTION_CLASS = "site-navigation-section";
const OPEN_SECTION_CLASS = "site-navigation-open";
const CLOSED_SECTION_CLASS = "site-navigation-closed";

/**
 * Keeps the active row in view inside the open section's scrolling region,
 * between its pinned header and the closed sections pinned below it. Only
 * the region scrolls, never the page.
 */
function revealActiveRow(column: HTMLElement): void {
  const region = column.querySelector<HTMLElement>(".side-navigation-content");
  const row = column.querySelector<HTMLElement>(
    `.side-navigation-item[data-active]:not(.${SECTION_CLASS}) > .row`,
  );
  if (!region || !row) return;
  const top =
    column.querySelector(`.${OPEN_SECTION_CLASS}`)?.getBoundingClientRect()
      .bottom ?? region.getBoundingClientRect().top;
  const bottom =
    column
      .querySelector(`.${CLOSED_SECTION_CLASS}`)
      ?.closest(".side-navigation-group")
      ?.getBoundingClientRect().top ?? region.getBoundingClientRect().bottom;
  const box = row.getBoundingClientRect();
  if (box.top >= top && box.bottom <= bottom) return;
  region.scrollTop += box.top - (top + bottom - box.height) / 2;
}

/**
 * The navigation column: Pragma's `SideNavigation` with the site's name and
 * command palette in its header, the sections as an accordion, and the
 * playground and demo sign-in in its footer. The rows are repeating rows:
 * the tier's body line with equal block padding, touching, with their
 * labels on the tier's baseline grid.
 *
 * PROTOTYPE (Spec 027 FR-008a), an upstream candidate for Pragma
 * SideNavigation, which has no accordion and nests one level. Exactly one
 * section is open: the current page's lens, or Home on pages outside the
 * lenses, so the server derives it from the route. The open section's
 * header row stays pinned at the top of the navigation region while its
 * items scroll there; the closed sections are pinned at its bottom, beside
 * the footer's utilities, so every section stays in view. Opening a section
 * is visiting its lens: the headers are links that expose the accordion
 * state through `aria-expanded`. The composition uses SideNavigation's own
 * rows and groups; styles.css only pins them.
 */
export default function SiteNavigation({
  className,
}: SiteNavigationProps): ReactElement {
  const router = useRouter();
  const pathname = useRouterState(({ location }) => location.pathname);
  const currentLens = useRouterState(({ match }) => {
    if (match?.kind !== "route") return undefined;
    const meta: SiteRouteMeta | undefined = match.route.meta;
    return meta?.lensOf ?? (meta?.lens ? match.name : undefined);
  });
  const lenses = useMemo(
    () =>
      Object.entries(router.routes)
        .flatMap(([name, route]) => {
          const meta: SiteRouteMeta | undefined = route.meta;
          return meta?.lens
            ? [{ ...meta.lens, name, href: router.buildPath(name as "home") }]
            : [];
        })
        .sort((left, right) => left.order - right.order),
    [router],
  );
  const { value: shortcuts } = usePreferredShortcuts();
  const mobile = useSyncExternalStore(
    subscribeMobile,
    isMobile,
    isServerMobile,
  );
  const [components, setComponents] = useState<readonly ComponentLink[] | null>(
    null,
  );
  const openSection = currentLens ?? "home";
  const column = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shortcuts === "off") return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!isShortcutKey(event)) return;
      const lens = lenses.find(({ shortcut }) => shortcut === event.key);
      if (!lens) return;
      event.preventDefault();
      router.navigate(lens.name as "home");
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [lenses, router, shortcuts]);

  const destinations = new Map<string, Destination>();
  const sectionRow = ({
    name,
    label,
    shortcut,
    href,
  }: (typeof lenses)[number]): NavItem => {
    const open = name === openSection;
    destinations.set(href, { to: name, lens: { label, shortcut }, open });
    return {
      label,
      url: href,
      icon: lensIcons[name],
      className: `${SECTION_CLASS} ${open ? OPEN_SECTION_CLASS : CLOSED_SECTION_CLASS}`,
    };
  };

  const openLens = lenses.find(({ name }) => name === openSection);
  const openItems: NavItem[] = openLens ? [sectionRow(openLens)] : [];
  if (openSection === "components") {
    // The overview link points at the catalog's heading, so its address stays
    // distinct from the section header's for SideNavigation's index.
    const overview = router.buildPath("components", {
      hash: "lens-components-title",
    });
    destinations.set(overview, {
      to: "components",
      hash: "lens-components-title",
    });
    openItems.push(
      { label: "All components", url: overview },
      ...(components
        ? componentNavItems(components, (uri) => {
            const entity = router.buildPath("componentEntity", {
              params: { uri },
            });
            destinations.set(entity, {
              to: "componentEntity",
              params: { uri },
            });
            return entity;
          })
        : []),
    );
  }
  const closedItems = lenses
    .filter(({ name }) => name !== openSection)
    .map(sectionRow);

  const playground = router.buildPath("playground");
  destinations.set(playground, { to: "playground" });
  const signIn = router.buildPath("account", { search: { auth: "1" } });
  destinations.set(signIn, { to: "account", search: { auth: "1" } });

  // The row of the current page, or else the open section's header.
  const currentUrl = destinations.has(pathname) ? pathname : openLens?.href;

  // Bring the active row into view on load, on navigation, and once the
  // component index arrives.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the index's arrival adds the row to reveal, so it re-runs the reveal.
  useEffect(() => {
    const node = column.current;
    if (!node || currentUrl === undefined) return;
    const frame = requestAnimationFrame(() => revealActiveRow(node));
    return () => cancelAnimationFrame(frame);
  }, [components, currentUrl]);

  // …and when a phone's menu opens, since a closed menu shows no rows.
  useEffect(() => {
    const node = column.current;
    if (!node) return;
    const observer = new MutationObserver(() =>
      requestAnimationFrame(() => revealActiveRow(node)),
    );
    observer.observe(node, {
      attributeFilter: ["data-expanded"],
      subtree: true,
    });
    return () => observer.disconnect();
  }, []);

  return (
    <NavigationContext.Provider value={{ destinations, currentLens }}>
      <div
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
        ref={column}
      >
        {openSection === "components" && components === null ? (
          <ComponentIndexLoader onLoad={setComponents} />
        ) : null}
        <SideNavigation
          // On a phone the open navigation covers the page: a new page closes it.
          key={mobile ? pathname : "rail"}
          aria-label="Lenses"
          brand={
            <div className={`${componentCssClassName}-brand`}>
              <Link
                aria-label="Pragma home"
                className={`${componentCssClassName}-wordmark ds spacing-text-seat`}
                to="home"
              >
                Pragma
              </Link>
              <CommandPalette search="search" />
            </div>
          }
          className={`${componentCssClassName}-rail spacing-control-group`}
          currentUrl={currentUrl}
          footerRoot={{
            key: "utilities",
            items: [
              { label: "Playground", url: playground, icon: "code" },
              { label: "Demo sign-in", url: signIn, icon: "user" },
            ],
          }}
          LinkComponent={NavigationLink}
          root={{
            key: "site",
            items: [
              { key: "open-section", items: openItems },
              { key: "closed-sections", items: closedItems },
            ],
          }}
          skipTo="#prism-canvas"
        />
      </div>
    </NavigationContext.Provider>
  );
}
