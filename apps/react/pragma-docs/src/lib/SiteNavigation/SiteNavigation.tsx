import { CommandPalette } from "@canonical/prism";
import {
  type LinkComponentProps,
  type NavItem,
  SideNavigation,
} from "@canonical/react-ds-app";
import { Icon } from "@canonical/react-ds-global";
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
import usePageContents from "./usePageContents.js";
import "./styles.css";

const componentCssClassName = "site-navigation";

/** The router's `Link` over route names the navigation reads at runtime. */
const RouteLink = Link as unknown as ComponentType<
  Omit<Destination, "lens"> & Omit<ComponentProps<"a">, "href">
>;

interface NavigationState {
  /** Where each navigation address leads. */
  readonly destinations: ReadonlyMap<string, Destination>;
  /** The list route of the lens the current page belongs to. */
  readonly currentLens: string | undefined;
  /** The address of the current page, canonical for a component page. */
  readonly currentPath?: string;
  /** The id of the page section the reader is in. */
  readonly currentSection?: string;
  /** The disclosure of the Components section, whose header carries it. */
  readonly sectionToggle?: {
    /** Whether Components is the open section. */
    readonly open: boolean;
    /** Whether the reader has folded the open section away. */
    readonly collapsed: boolean;
    /** The ids of the tier rows the button controls, once they are drawn. */
    readonly controls: readonly string[];
    readonly onToggle: () => void;
  };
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
 * The Components header carries a disclosure button beside its link (a
 * button cannot sit inside the link): it folds the open section away and
 * back, or opens the section when another one is open. The disclosure
 * state is the button's alone (`aria-expanded`, `aria-controls` on the tier
 * rows, which stay in the page, hidden, while folded); the link only
 * navigates.
 */
function NavigationLink({
  href = "",
  "aria-current": ariaCurrent,
  ...props
}: LinkComponentProps): ReactElement {
  const router = useRouter();
  const {
    destinations,
    currentLens,
    currentPath,
    currentSection,
    sectionToggle,
  } = useContext(NavigationContext);
  const destination = destinations.get(href);
  if (href.startsWith("#")) {
    // A link into the current page's sections.
    return (
      <a
        aria-current={href.slice(1) === currentSection ? "location" : undefined}
        href={href}
        {...props}
      />
    );
  }
  if (!destination) {
    return <a aria-current={ariaCurrent} href={href} {...props} />;
  }

  const { lens, open, ...route } = destination;
  const marked = ariaCurrent || (lens && route.to === currentLens);
  const toggle = lens && route.to === "components" ? sectionToggle : undefined;
  const expanded = toggle ? toggle.open && !toggle.collapsed : open;
  return (
    <>
      <RouteLink
        {...route}
        {...props}
        aria-current={
          marked ? (href === currentPath ? "page" : "true") : undefined
        }
        aria-expanded={toggle ? undefined : open}
        aria-keyshortcuts={lens?.shortcut}
      />
      {toggle ? (
        <button
          aria-controls={
            toggle.controls.length > 0 ? toggle.controls.join(" ") : undefined
          }
          aria-expanded={expanded}
          aria-label="Component tiers"
          className={`${componentCssClassName}-toggle ds spacing-control-seat-metrics`}
          onClick={() => {
            if (toggle.open) toggle.onToggle();
            else router.navigate(route.to as "home");
          }}
          type="button"
        >
          <Icon
            className={`${componentCssClassName}-chevron`}
            icon="chevron-down"
          />
        </button>
      ) : null}
    </>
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

const NO_PARAMS: Readonly<Record<string, unknown>> = {};

/** Classes the accordion's layout and its type levels key on. */
const SECTION_CLASS = "site-navigation-section";
const RULED_CLASS = "site-navigation-ruled";

/** The id on a tier's row, for the Components button's `aria-controls`. */
const tierId = (key: string | undefined): string =>
  `${componentCssClassName}-${key}`;
const ABOVE_CLASS = "site-navigation-above";
const OPEN_CLASS = "site-navigation-open";
const BELOW_CLASS = "site-navigation-below";
const CONTENTS_CLASS = "site-navigation-contents";

/**
 * Keeps the active row, and the page's index under it, in view inside the
 * open section's scrolling region, between the sections stuck above and
 * below it when the region overflows. Only the region scrolls, never the
 * page.
 */
function revealActiveRow(column: HTMLElement): void {
  const region = column.querySelector<HTMLElement>(".side-navigation-content");
  const row = column.querySelector<HTMLElement>(
    `.side-navigation-item[data-active]:not(.${SECTION_CLASS}) > .row`,
  );
  // A row inside a closed tier has no box yet: its tier reveals it on opening.
  if (!region || !row?.getClientRects().length) return;
  const topEdge =
    column
      .querySelector(`.${OPEN_CLASS}`)
      ?.closest(".side-navigation-group")
      ?.getBoundingClientRect().bottom ?? region.getBoundingClientRect().top;
  const bottomEdge =
    column
      .querySelector(`.${BELOW_CLASS}`)
      ?.closest(".side-navigation-group")
      ?.getBoundingClientRect().top ?? region.getBoundingClientRect().bottom;
  const box = row.getBoundingClientRect();
  const contents = column.querySelectorAll(`.${CONTENTS_CLASS}`);
  const end = contents.length
    ? contents[contents.length - 1].getBoundingClientRect().bottom
    : box.bottom;
  // The band's edges fade over two rows where more lies beyond them: the
  // row and its index stay clear of both fades (a short band shrinks them).
  const fade = Math.max(
    0,
    Math.min(2 * box.height, (bottomEdge - topEdge - (end - box.top)) / 2),
  );
  const top = topEdge + fade;
  const bottom = bottomEdge - fade;
  if (box.top >= top && end <= bottom) return;
  // Centre the row and its index in the band, or start the band with the
  // row when they do not fit.
  const slack = Math.max(0, bottom - top - (end - box.top));
  region.scrollTop += box.top - top - slack / 2;
}

/**
 * Tracks which of the page's sections the reader is in: the last whose
 * heading has passed a line a quarter of the way down the page's scroller,
 * or the last section once the page is scrolled to its end.
 * IntersectionObservers report headings crossing that line, and entering
 * or leaving the view; the headings are found by id at each update, since
 * they may arrive after the index: the server streams a page's content in
 * after its frame, and a navigation renders the new page after its index.
 */
function useCurrentSection(ids: readonly string[]): string | undefined {
  const [current, setCurrent] = useState<string | undefined>(undefined);
  const key = ids.join(" ");
  // biome-ignore lint/correctness/useExhaustiveDependencies: the ids are compared by value, through their key.
  useEffect(() => {
    const canvas = document.getElementById("prism-canvas");
    if (!ids.length || !canvas) {
      setCurrent(undefined);
      return;
    }
    let observed: HTMLElement[] = [];
    let frame = 0;
    const observers = ["0px 0px -75% 0px", "0px"].map(
      (rootMargin) => new IntersectionObserver(() => update(), { rootMargin }),
    );
    const watch = (headings: HTMLElement[]): void => {
      if (
        headings.length === observed.length &&
        headings.every((heading, index) => heading === observed[index])
      ) {
        return;
      }
      for (const observer of observers) {
        observer.disconnect();
        for (const heading of headings) observer.observe(heading);
      }
      observed = headings;
    };
    const update = (): void => {
      // A heading hidden while its page loads has no box to measure.
      const headings = ids
        .map((id) => document.getElementById(id))
        .filter(
          (node): node is HTMLElement =>
            node !== null && node.getClientRects().length > 0,
        );
      watch(headings);
      if (!headings.length) return;
      // The page scrolls in its own region on a wide screen, or as a
      // document; which one is read at each update.
      const own = canvas.scrollHeight > canvas.clientHeight + 1;
      const scroller = own ? canvas : document.documentElement;
      const top = own ? canvas.getBoundingClientRect().top : 0;
      const height = own ? canvas.clientHeight : innerHeight;
      const line = top + height / 4;
      const atEnd =
        scroller.scrollTop > 0 &&
        scroller.scrollTop + height >= scroller.scrollHeight - 2;
      let next = headings[0].id;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) next = heading.id;
      }
      setCurrent(atEnd ? headings[headings.length - 1].id : next);
    };
    const schedule = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    // A page rendered anew brings new headings.
    const mutations = new MutationObserver(schedule);
    mutations.observe(canvas, { childList: true, subtree: true });
    canvas.addEventListener("scrollend", update);
    window.addEventListener("scrollend", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      for (const observer of observers) observer.disconnect();
      canvas.removeEventListener("scrollend", update);
      window.removeEventListener("scrollend", update);
    };
  }, [key]);
  return current;
}
/**
 * The navigation column: Pragma's `SideNavigation` with the site's name and
 * command palette in its header, the sections as an accordion, and the
 * playground and demo sign-in in its footer. The rows are repeating rows:
 * the tier's body line with equal block padding, touching, with their
 * labels on the tier's baseline grid.
 *
 * PROTOTYPE (Spec 027 FR-008a, FR-008b, FR-008d), an upstream candidate
 * for Pragma SideNavigation, which has no accordion, nests one level and
 * has no in-page index. Two accordion levels:
 * - Sections, in their fixed order. Exactly one is open: the current
 *   page's lens, or Home outside the lenses, so the server derives it from
 *   the route. The sections below it follow its last row; only when its
 *   items overflow the panel do the sections above it and its header stick
 *   to the top of the navigation region and the sections below it to the
 *   bottom, while its items scroll between them. The footer's utilities
 *   stay at the panel's bottom.
 *   Opening a section is visiting its lens: the headers are links that
 *   state the open one through `aria-expanded`.
 * - Inside Components, each tier is SideNavigation's own expandable row,
 *   which discloses without navigating; the current component's tier is
 *   open.
 * Under the current component, its page's sections are listed, like a
 * table of contents, with the one the reader is in marked
 * `aria-current="location"`. styles.css only lays out, sets the type of
 * and marks SideNavigation's rows.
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
  const contentsSource = useRouterState(({ match }) => {
    if (match?.kind !== "route") return undefined;
    const meta: SiteRouteMeta | undefined = match.route.meta;
    return meta?.contents;
  });
  const params =
    (useRouterState(({ match }) =>
      match?.kind === "route" ? match.params : undefined,
    ) as Readonly<Record<string, unknown>> | undefined) ?? NO_PARAMS;
  // The component page the reader is on, by the matched route's decoded
  // CURIE, so equivalent addresses (an unencoded colon, a trailing slash)
  // read as the same page.
  const entityUri = useRouterState(({ match }) =>
    match?.kind === "route" &&
    match.name === "componentEntity" &&
    typeof match.params.uri === "string"
      ? match.params.uri
      : undefined,
  );
  const currentPath = entityUri
    ? router.buildPath("componentEntity", { params: { uri: entityUri } })
    : pathname;
  const sections = usePageContents(contentsSource, params);
  const currentSection = useCurrentSection(sections.map(({ id }) => id));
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
  // The addresses (canonical, so equivalent URLs share one entry) at which
  // the reader folded the open section away; empty on the server and the
  // first client render, so both draw it expanded.
  const [foldedAt, setFoldedAt] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const collapsed = foldedAt.has(currentPath);
  const column = useRef<HTMLDivElement>(null);
  const revealPending = useRef(false);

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
  const openIndex = Math.max(
    0,
    lenses.findIndex(({ name }) => name === openSection),
  );
  const sectionRow = (
    { name, label, shortcut, href }: (typeof lenses)[number],
    index: number,
  ): NavItem => {
    const place =
      index < openIndex
        ? ABOVE_CLASS
        : index > openIndex
          ? BELOW_CLASS
          : OPEN_CLASS;
    destinations.set(href, {
      to: name,
      lens: { label, shortcut },
      open: index === openIndex,
    });
    return {
      label,
      url: href,
      // A rule above every section but the first, so rules fall only between
      // sections, whichever side of the open section they sit on.
      className: [SECTION_CLASS, place, index > 0 ? RULED_CLASS : ""]
        .filter(Boolean)
        .join(" "),
    };
  };
  const sectionRows = lenses.map(sectionRow);

  const openItems: NavItem[] = [];
  if (lenses[openIndex]?.name === "components") {
    for (const tier of components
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
      : []) {
      // The page's own sections follow its row, inside its tier.
      const items = tier.items.flatMap((item) =>
        item.url === currentPath
          ? [
              item,
              ...sections.map(({ id, title }) => ({
                label: title,
                url: `#${id}`,
                className: CONTENTS_CLASS,
              })),
            ]
          : [item],
      );
      // Folded tiers stay in the page, hidden, so the button's
      // `aria-controls` always resolves.
      openItems.push({
        ...tier,
        id: tierId(tier.key),
        hidden: collapsed || undefined,
        items,
      } as NavItem);
    }
  }
  const controls = openItems.flatMap((item) => {
    const { id } = item as { id?: string };
    return id ? [id] : [];
  });

  const playground = router.buildPath("playground");
  destinations.set(playground, { to: "playground" });
  const signIn = router.buildPath("account", { search: { auth: "1" } });
  destinations.set(signIn, { to: "account", search: { auth: "1" } });

  // The row of the current page, or else the open section's header.
  const currentUrl = destinations.has(currentPath)
    ? currentPath
    : lenses[openIndex]?.href;

  // Bring the active row into view on load, on navigation, and once the
  // component index arrives.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the index's arrival adds the row to reveal, so it re-runs the reveal.
  useEffect(() => {
    const node = column.current;
    if (!node || currentUrl === undefined) return;
    revealPending.current = true;
    const frame = requestAnimationFrame(() => revealActiveRow(node));
    return () => cancelAnimationFrame(frame);
  }, [components, currentUrl]);

  // …when a phone's menu opens, since a closed menu shows no rows, and when
  // the current tier opens to show its row. A tier the reader opens later
  // leaves the list where it is.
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
    const onToggle = ({ target }: Event): void => {
      if (
        revealPending.current &&
        target instanceof HTMLDetailsElement &&
        target.open &&
        target.querySelector(".side-navigation-item[data-active]")
      ) {
        revealPending.current = false;
        requestAnimationFrame(() => revealActiveRow(node));
      }
    };
    // `toggle` does not bubble: the column listens in the capture phase.
    node.addEventListener("toggle", onToggle, true);
    return () => {
      observer.disconnect();
      node.removeEventListener("toggle", onToggle, true);
    };
  }, []);

  return (
    <NavigationContext.Provider
      value={{
        destinations,
        currentLens,
        currentPath,
        currentSection,
        sectionToggle: {
          open: openSection === "components",
          collapsed,
          controls,
          onToggle: () =>
            setFoldedAt((current) => {
              const next = new Set(current);
              if (!next.delete(currentPath)) next.add(currentPath);
              return next;
            }),
        },
      }}
    >
      <div
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
        ref={column}
      >
        {lenses[openIndex]?.name === "components" && components === null ? (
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
              { label: "Playground", url: playground },
              { label: "Demo sign-in", url: signIn },
            ],
          }}
          LinkComponent={NavigationLink}
          root={{
            key: "site",
            items: [
              {
                key: "sections-above",
                items: sectionRows.slice(0, openIndex + 1),
              },
              { key: "open-section", items: openItems },
              {
                key: "sections-below",
                items: sectionRows.slice(openIndex + 1),
              },
            ],
          }}
          skipTo="#prism-canvas"
        />
      </div>
    </NavigationContext.Provider>
  );
}
