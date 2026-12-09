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
  useState,
  useSyncExternalStore,
} from "react";
import { useRelayEnvironment } from "react-relay";
import ThemeSelector from "#lib/ThemeSelector";
import type { SiteRouteMeta } from "../../routes.js";
import {
  type ComponentLink,
  componentNavGroup,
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
 * other pages, its key through `aria-keyshortcuts`, and its label as its
 * name.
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

  const { lens, ...route } = destination;
  const marked = ariaCurrent || (lens && route.to === currentLens);
  return (
    <RouteLink
      {...route}
      {...props}
      aria-current={marked ? (href === pathname ? "page" : "true") : undefined}
      aria-keyshortcuts={lens?.shortcut}
      aria-label={lens?.label}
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

/**
 * The navigation column: Pragma's `SideNavigation` with the site's name and
 * command palette in its header, the lenses, the component index while the
 * reader is in the Components lens, and the playground and demo sign-in in
 * its footer. Its rows are repeating rows: the tier's body line with equal
 * block padding, touching, with their labels on the tier's baseline grid.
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
  const inComponents = currentLens === "components";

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
  const lensItems: NavItem[] = lenses.map(({ name, label, shortcut, href }) => {
    destinations.set(href, { to: name, lens: { label, shortcut } });
    return {
      label,
      url: href,
      icon: lensIcons[name],
      slot: shortcut === undefined ? undefined : <kbd>{shortcut}</kbd>,
    };
  });
  const componentGroups =
    inComponents && components
      ? componentNavGroup(components, (uri) => {
          const href = router.buildPath("componentEntity", {
            params: { uri },
          });
          destinations.set(href, { to: "componentEntity", params: { uri } });
          return href;
        })
      : [];
  const playground = router.buildPath("playground");
  destinations.set(playground, { to: "playground" });
  const signIn = router.buildPath("account", { search: { auth: "1" } });
  destinations.set(signIn, { to: "account", search: { auth: "1" } });

  // The row of the current page, or else the row of its lens.
  const currentUrl = destinations.has(pathname)
    ? pathname
    : lenses.find(({ name }) => name === currentLens)?.href;

  return (
    <NavigationContext.Provider value={{ destinations, currentLens }}>
      <div
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
      >
        {inComponents && components === null ? (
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
            items: [{ key: "lenses", items: lensItems }, ...componentGroups],
          }}
          skipTo="#prism-canvas"
        />
        <div className={`${componentCssClassName}-theme`}>
          <ThemeSelector />
        </div>
      </div>
    </NavigationContext.Provider>
  );
}
